"""Select a small SDMX CSV from an official BIS flat ZIP, entirely locally."""
import argparse
import csv
import io
import zipfile
from pathlib import Path

FLOWS = {
    "WS_CBPOL": ("M", "REF_AREA", {}),
    "WS_EER": ("M", "REF_AREA", {"EER_TYPE": "R", "EER_BASKET": "B"}),
    "WS_CREDIT_GAP": ("Q", "BORROWERS_CTY", {"TC_BORROWERS": "P", "TC_LENDERS": "A", "CG_DTYPE": "C"}),
}
COUNTRIES = {"KR", "US", "XM", "JP", "GB", "CN"}


def select_csv(archive, flow, countries, start):
    freq, country, dims = FLOWS[flow]
    if not countries or not set(countries) <= COUNTRIES or not 1900 <= start <= 2100:
        raise ValueError("Invalid countries or start year")
    output = io.StringIO(newline="")
    writer = csv.writer(output)
    selected = 0
    with zipfile.ZipFile(archive) as z:
        info = z.getinfo(f"{flow}_csv_flat.csv")
        if info.file_size > 1024**3:
            raise ValueError("Archive member exceeds 1 GiB")
        with z.open(info) as member:
            rows = csv.reader(io.TextIOWrapper(member, encoding="utf-8-sig", newline=""))
            header = next(rows)
            keys = [x.split(":")[0].strip().upper() for x in header]
            fields = ["STRUCTURE_ID", "FREQ", country, *dims, "TIME_PERIOD", "OBS_VALUE", "UNIT_MEASURE"]
            if flow != "WS_EER" or "UNIT_MULT" in keys:
                fields.append("UNIT_MULT")
            if len(set(keys)) != len(keys) or not set(fields) <= set(keys):
                raise ValueError("Missing or duplicate SDMX columns")
            idx = {k: i for i, k in enumerate(keys)}
            writer.writerow(fields)
            for row in rows:
                if len(row) != len(keys):
                    raise ValueError("Malformed CSV row")
                def get(k):
                    return row[idx[k]].strip()
                def code(k):
                    return get(k).split(":")[0].strip()
                if code(country) not in countries or any(code(k) != v for k, v in dims.items()):
                    continue
                ident = get("STRUCTURE_ID")
                if not (ident == f"BIS:{flow}(1.0)" or ident.startswith(f"BIS:{flow}(1.0):")):
                    continue
                period = get("TIME_PERIOD")
                if flow == "WS_EER" and not period and not get("OBS_VALUE") and not code("FREQ"):
                    writer.writerow([get(k) for k in fields])
                elif code("FREQ") == freq and period[:4].isdigit() and int(period[:4]) >= start:
                    writer.writerow([get(k) for k in fields])
                    selected += bool(get("OBS_VALUE"))
                if output.tell() > 2 * 1024 * 1024:
                    raise ValueError("Selected CSV exceeds 2 MiB")
    result = output.getvalue().encode("utf-8")
    if not selected or len(result) > 2 * 1024 * 1024:
        raise ValueError("No observations or CSV too large")
    return result, selected


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path)
    p.add_argument("--flow", required=True, choices=FLOWS)
    p.add_argument("--countries", required=True, nargs="+", choices=sorted(COUNTRIES))
    p.add_argument("--start", type=int, default=2020)
    p.add_argument("--output", required=True, type=Path)
    a = p.parse_args()
    result, count = select_csv(a.archive, a.flow, set(a.countries), a.start)
    with a.output.open("xb") as f:
        f.write(result)
    print(f"{count} nonempty observation rows selected; browser validates series and units.")


if __name__ == "__main__":
    main()
