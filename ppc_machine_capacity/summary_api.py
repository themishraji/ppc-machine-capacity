from cs.platform.web import JsonAPI
from cs.platform.web.root import Internal
from cdb import sqlapi

class CapacitySummary(JsonAPI):
    pass


@Internal.mount(app=CapacitySummary, path="kln_capacity_summary")
def _mount_app():
    return CapacitySummary()



class CapacitySummaryData:

    def summary_data(self, filters=None):
        import logging

        plant_code = filters.get("Plant Code", "ALL").strip()
        apply_plant_filter = plant_code not in ("", "ALL")

        data = []

        try:
            if apply_plant_filter:
                master_query = f"SELECT * FROM kln_capacity_master WHERE plant_code='{plant_code}'"
            else:
                master_query = "SELECT * FROM kln_capacity_master"

            master_rs = sqlapi.RecordSet2(sql=master_query)

            machine_count_map = {}
            ideal_ct_map = {}

            for rec in master_rs:
                machine_op = rec.machine_operation
                work_center = rec.work_center
                ideal_cycle_time = rec.ideal_cycle_time or 0

                if machine_op not in machine_count_map:
                    machine_count_map[machine_op] = set()
                    ideal_ct_map[machine_op] = 0

                machine_count_map[machine_op].add(work_center)
                ideal_ct_map[machine_op] += ideal_cycle_time

            machine_count_map = {
                op: len(wc_set) for op, wc_set in machine_count_map.items()
            }

            # Query schedule table
            where_clause = "strftime('%Y-%m', order_date) = strftime('%Y-%m', 'now')"
            # where_clause = "FORMAT(order_date, 'yyyy-MM') = FORMAT(GETDATE(), 'yyyy-MM')"
            if apply_plant_filter:
                where_clause += f" AND plant_code = '{plant_code}'"

            # schedule_sql = f"""
            #     SELECT
            #         plant_code,
            #         machine_operation,
            #         SUM(cap_hrs) AS cap_hrs,
            #         SUM(util) AS util,
            #         SUM(gap_hrs) AS gap_hrs,
            #         SUM(days_booked) AS days_booked,
            #         SUM(schedule_qty) AS schedule_qty
            #     FROM kln_capacity_schedule
            #     WHERE {where_clause}
            #     GROUP BY plant_code, machine_operation;
            # """

            schedule_sql = f"""
            SELECT
                plant_code,
                machine_operation,
                SUM(cap_hrs) AS cap_hrs,
                SUM(util) AS util,
                SUM(gap_hrs) AS gap_hrs,
                SUM(days_booked) AS days_booked,
                SUM(schedule_qty) AS schedule_qty,
                SUM(machine_req) AS machine_req
            FROM kln_capacity_schedule
            WHERE {where_clause}
            GROUP BY plant_code, machine_operation;
            """

            schedule_rs = sqlapi.RecordSet2(sql=schedule_sql)

            for rec in schedule_rs:
                machine_op = rec.machine_operation
                machine_count = machine_count_map.get(machine_op, 0)
                ideal_cycle_time = ideal_ct_map.get(machine_op, 0)
                avg_util = rec.util / machine_count if machine_count else 0
                machine_req = rec.machine_req

                data.append({
                    "plant_code": rec.plant_code,
                    "machine_operation": machine_op,
                    "cap_hrs": rec.cap_hrs,
                    "gap_hrs": rec.gap_hrs,
                    "util": round(avg_util, 2),
                    "days_booked": rec.days_booked,
                    "schedule_qty": rec.schedule_qty,
                    "ideal_cycle_time": ideal_cycle_time,
                    "machine_count": machine_count,
                    "machine_req": machine_req
                })

        except Exception as e:
            logging.exception("Error occurred in logic_for_api")
            return {"error": str(e), "objects": []}

        return {"objects": data}


@CapacitySummary.path(model=CapacitySummaryData, path="")
def _path():
    return CapacitySummaryData()


@CapacitySummary.json(model=CapacitySummaryData)
def _json(model, request):
    filters = {}

    plant_code = request.params.get('plant_code')

    if plant_code:
        filters['Plant Code'] = plant_code

    return model.summary_data(filters=filters)


