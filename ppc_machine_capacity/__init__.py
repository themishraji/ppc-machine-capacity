from cdb.objects import Object
from datetime import datetime
from pathlib import Path
from cdb import sqlapi, CADDOK
from cdb.objects import ViewObject
import csv
import uuid


class CapacitySummary(ViewObject):
    __classname__ = "kln_capacity_summary"
    __maps_to__ = "kln_capacity_summary"


class MachineCapacityMaster(Object):
    __maps_to__ = "kln_capacity_master"
    __classname__ = "kln_capacity_master"


class CapacitySchedule(Object):
    __maps_to__ = "kln_capacity_schedule"
    __classname__ = "kln_capacity_schedule"

    @staticmethod
    def convert_date(date_str):
        if not date_str:
            return None
        try:
            parsed_date = datetime.strptime(date_str, '%m-%d-%Y')
            return parsed_date
        except ValueError:
            print(f"Error parsing date: {date_str}. Expected format: 'MM-DD-YYYY'")
            return None

    @staticmethod
    def _get_server_path(filename):
        return str(Path(CADDOK.TMPDIR) / Path(filename).name)

    @classmethod
    def on_KLN_Import_now(cls, ctx):
        client_file = ctx.sys_args["localfileupload"]
        server_file = cls._get_server_path(client_file)
        ctx.download_from_client(client_file, server_file, 0)

    @classmethod
    def on_KLN_Import_post(cls, ctx):
        # The file is now transferred
        client_file = ctx.sys_args["localfileupload"]
        server_file = cls._get_server_path(client_file)

        if not client_file.lower().endswith('.csv'):
            ctx.display_hint("❌ Invalid File Format. Only CSV files are allowed.")

        if not server_file:
            ctx.display_hint(f"❌ File not found on server: '{server_file}'")

        with open(server_file, 'r', encoding='utf-8-sig') as csv_file:
            csv_reader = csv.DictReader(csv_file)
            row_count = 0
            success_count = 0
            error_count = 0

            for row in csv_reader:
                row_count += 1
                try:
                    order_date_raw = row.get('Schedule Date', '').strip()
                    order_date = cls.convert_date(order_date_raw)

                    if order_date is None:
                        error_count += 1
                        continue

                    current_year = datetime.now().year
                    current_month = datetime.now().month
                    if order_date.year != current_year or order_date.month != current_month:
                        error_count += 1
                        continue

                    operation = row.get('Operation', '').strip()
                    work_center = row.get('Work Center', '').strip()
                    die_no = row.get('Die No', '').strip()
                    part_name = row.get('Part Name', '').strip()
                    schedule = int(row.get('Schedule', '0').strip())
                    plant_code = row.get('Plant Code', '').strip()

                    res = sqlapi.RecordSet2("kln_capacity_master ",
                                            f"die_no='{die_no}' AND machine_operation='{operation}' AND work_center='{work_center}' ")

                    if not res:
                        ctx.display_hint(
                            f"⚠️ No capacity master found for die {die_no}, operation {operation}, work center {work_center}")
                        error_count += 1
                        continue

                    ideal_ct = res[0]['ideal_cycle_time'] or 0.0
                    ideal_cap = res[0]['ideal_cap'] or 0.0

                    # Calculate metrics
                    util = round(((ideal_ct * schedule) / (22 * 0.9 * 26 * 3600)) * 100, 2)
                    days_booked = round(schedule / ((3600 / ideal_ct) * 22 * 0.9), 2)
                    cap_hrs = round(days_booked * 22, 2)
                    gap_hrs = round((ideal_cap - cap_hrs), 2)
                    spare = cap_hrs - gap_hrs
                    machine_required = round(((ideal_ct * schedule) / (22 * 0.85 * 25 * 3600)), 2)

                    check_query = f"""
                        SELECT COUNT(*) as count FROM kln_capacity_schedule
                        WHERE machine_operation = '{operation}' AND work_center = '{work_center}'
                        AND die_no = '{die_no}'
                        AND order_date = '{order_date.strftime('%Y-%m-%dT%H:%M:%S')}'
                    """

                    result = sqlapi.RecordSet2(sql=check_query)

                    if result and result[0]['count'] > 0:
                        update_query = f"""
                            UPDATE kln_capacity_schedule 
                            SET part_name = '{part_name}', 
                            schedule_qty = '{schedule}',
                            util = '{util}',
                            days_booked = {days_booked},
                            gap_hrs = '{gap_hrs}', 
                            cap_hrs = '{cap_hrs}', 
                            ideal_ct = '{ideal_ct}', 
                            machine_req = '{machine_required}',
                            spare_hrs = '{spare}'
                            WHERE machine_operation = '{operation}' 
                            AND work_center = '{work_center}'         
                            AND die_no = '{die_no}' 
                            AND order_date = '{order_date.strftime('%Y-%m-%dT%H:%M:%S')}'
                            AND plant_code = '{plant_code}'
                        """
                        sqlapi.SQL(update_query)
                    else:
                        cdb_object_id = str(uuid.uuid4())
                        insert_query = f"""
                            INSERT INTO kln_capacity_schedule 
                            (cdb_object_id, order_date, machine_operation, work_center, 
                             die_no, part_name, schedule_qty, 
                             util, days_booked, gap_hrs, cap_hrs, ideal_ct, machine_req, spare_hrs, plant_code)
                            VALUES ('{cdb_object_id}', '{order_date.strftime('%Y-%m-%dT%H:%M:%S')}', 
                                    '{operation}', '{work_center}', '{die_no}', '{part_name}', 
                                    '{schedule}', 
                                    '{util}', '{days_booked}', '{gap_hrs}', '{cap_hrs}', '{ideal_ct}', '{machine_required}', 
                                    '{spare}', '{plant_code}')
                        """
                        sqlapi.SQL(insert_query)

                    success_count += 1

                except Exception as e:
                    error_count += 1
                    ctx.display_hint(f"❌ Error processing row {row_count}: {e}")
                    continue

            if success_count > 0:
                ctx.display_hint(f"✅ File uploaded successfully: {success_count} row(s) processed.")
            else:
                ctx.display_hint(f"❌ File uploaded but no rows were processed successfully.")

            if error_count > 0:
                ctx.display_hint(f"⚠️ {error_count} row(s) failed due to errors.")
