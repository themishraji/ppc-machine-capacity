import csv
from cdb import sqlapi

csv_file_path = r"Z:\Centralized KTFL_PPC\Universal\Forging_Press.csv"

data = {}

sqlapi.SQL("DELETE FROM kln_ppc_machine_capacity")

with open(csv_file_path, 'r') as csv_file:
    csv_reader = csv.DictReader(csv_file)

    for row in csv_reader:
        plant_code = row.get('plant_code', '').strip()
        month_cap = row.get('month_cap', '').replace(',', '').strip()
        shift_cap = row.get('shift_cap', '').replace(',', '').strip()
        line_name = row.get('line_name', '').strip()

        if not month_cap or not shift_cap or not plant_code or not line_name:
            continue

        month_cap = int(float(month_cap))
        shift_cap = int(float(shift_cap))

        key = (line_name, plant_code)

        data[key] = (month_cap, shift_cap)

for (line_name, plant_code), (month_cap, shift_cap) in data.items():
    record = sqlapi.Record('kln_ppc_machine_capacity',
                           plant_code=plant_code,
                           line_name=line_name,
                           month_machine_capacity=month_cap,
                           shift_capacity=shift_cap)
    record.insert()

print("Machine Capacity data processing and insertion completed.")
