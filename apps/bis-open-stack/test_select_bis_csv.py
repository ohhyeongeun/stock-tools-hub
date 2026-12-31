import csv
import io
import tempfile
import unittest
import zipfile
from pathlib import Path

from select_bis_csv import select_csv


class SelectCsvTest(unittest.TestCase):
    def test_eer_preserves_only_matching_real_broad_metadata_and_months(self):
        csv_text = (
            "STRUCTURE_ID,FREQ,REF_AREA,EER_TYPE,EER_BASKET,TIME_PERIOD,OBS_VALUE,UNIT_MEASURE\n"
            "BIS:WS_EER(1.0),,KR,R,B,,,882\n"
            "BIS:WS_EER(1.0),M,KR,R,B,2026-01,95.09,\n"
            "BIS:WS_EER(1.0),M,KR,N,B,2026-01,100,882\n"
            "BIS:WS_EER(1.0),M,KR,R,B,2019-01,99,\n"
            "BIS:WS_EER(1.0),M,US,R,B,2026-01,125,\n"
        )
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "input.zip"
            with zipfile.ZipFile(path, "w") as z:
                z.writestr("WS_EER_csv_flat.csv", csv_text)
            data, count = select_csv(path, "WS_EER", {"KR"}, 2022)
            self.assertEqual(count, 1)
            rows = list(csv.DictReader(io.StringIO(data.decode())))
            self.assertEqual(len(rows), 2)
            self.assertEqual(rows[0]["UNIT_MEASURE"], "882")
            self.assertEqual(rows[1]["OBS_VALUE"], "95.09")
            with self.assertRaises(ValueError):
                select_csv(path, "WS_EER", {"JP"}, 2022)

    def test_wrong_columns_and_unsupported_country_fail(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "input.zip"
            with zipfile.ZipFile(path, "w") as z:
                z.writestr("WS_CBPOL_csv_flat.csv", "TIME_PERIOD,OBS_VALUE\n2026-01,5")
            with self.assertRaises(ValueError):
                select_csv(path, "WS_CBPOL", {"KR"}, 2022)
            with self.assertRaises(ValueError):
                select_csv(path, "WS_CBPOL", {"ZZ"}, 2022)


if __name__ == "__main__":
    unittest.main()
