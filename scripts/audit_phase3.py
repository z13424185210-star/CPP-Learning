"""Cross-check the two aggregate tables and the supplied discrepancy audit without fitting a model."""
import argparse
import csv
import json
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
REPORTED = {
    'acc': 'closed', 'macro_f1': 'closedF1', 'auroc': 'auroc', 'aupr_out': 'auprOut',
    'oscr': 'oscr', 'fpr95': 'fpr95', 'near_far': 'near', 'far_far': 'far', 'kar': 'kar',
}
METHODS = ['Open-RFNet-Native', 'S3R', 'ARPL（BN 重校准）', 'MLS', 'Gaussian Ours']
AUDIT_NAMES = ['Open-RFNet (Native)', 'S3R', 'ARPL (BN recal.)', 'MLS', 'Ours']


def audited_data():
    with (ROOT / 'research-data/benchmark_source.csv').open(encoding='utf-8-sig', newline='') as stream:
        source = list(csv.reader(stream))
    metrics = [row[0] for row in source[1:]]
    assert len(metrics) == 16 and len(set(metrics)) == 16
    with ZipFile(ROOT / '实验结果数据-12-04.xlsx') as workbook:
        table = ET.fromstring(workbook.read('xl/worksheets/sheet1.xml'))
    ns = {'x': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    cells = {c.attrib['r']: c.findtext('x:v', namespaces=ns) for c in table.findall('.//x:c', ns)}
    records = []
    derived = {}
    for i, method in enumerate(METHODS):
        column = 'BCDEF'[i]
        values = {}
        for row, metric in enumerate(metrics):
            v = float(cells[column + str(row + 15)])
            assert abs(v - float(source[row + 1][i + 1])) < 1e-12, (method, metric)
            values[metric] = v
        records.append({'name': method, 'values': {key: values[m] for m, key in REPORTED.items()}})
        uar, kar = values['uar'], values['kar']
        derived[AUDIT_NAMES[i]] = {
            'UAR from near/far FAR': (uar, 1 - (28 * values['near_far'] + 36 * values['far_far']) / 64),
            'GAP from KAR/UAR': (values['gap'], abs(kar - uar)),
            'H-mean from KAR/UAR': (values['hmean'], 2 * kar * uar / (kar + uar)),
            'Open-set accuracy from KAR/UAR': (values['os_acc'], (69 * kar + 64 * uar) / 133),
        }
    with (ROOT / 'research-data/metric_consistency_audit.csv').open(encoding='utf-8-sig', newline='') as stream:
        audit = list(csv.DictReader(stream))
    issues = []
    assert len(audit) == 20
    for row in audit:
        method, formula = row['method'], row['formula']
        reported, calculated = derived[method][formula]
        delta = 100 * (reported - calculated)
        assert abs(float(row['reported_percent']) - 100 * reported) < 1e-8
        assert abs(float(row['recomputed_percent']) - 100 * calculated) < 1e-8
        assert abs(float(row['reported_minus_recomputed_pp']) - delta) < 1e-8
        if abs(delta) > 1e-6:
            issues.append((method, formula, delta))
    assert len(issues) == 8 and {x[0] for x in issues} == {'Ours', 'S3R'}
    return {'rows': records}, issues


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='refresh public, allowlisted data from the workbook')
    args = parser.parse_args()
    data, mismatches = audited_data()
    dest = ROOT / 'src/data/phase3-results.json'
    if args.write:
        dest.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    else:
        assert json.loads(dest.read_text(encoding='utf-8')) == data
    print(f'80 source cells agree, 20 equations checked, {len(mismatches)} disputed outcomes withheld.')
