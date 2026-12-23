"""python -m unittest uji_bola   (dijalankan juga semasa image dibina, jadi skrip rosak tak sampai ke server)"""
import json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import bola
from bola import baris_afc, baris_mfl, gabung, nama, pilih_mfl, satu_asean, tarikh

# Ujian guna JDT sebagai contoh, walau apa pun pasukan dalam pasukan.json
bola.PASUKAN = {'nama': 'JDT', 'cari': ['JOHOR DARUL'], 'sumber': ['liga', 'fa'], 'tambahan': [{'tarikh': '2027-01-16', 'masa': '', 'lawan': 'Kuching City', 'piala': 'Final Piala FA', 'rumah': None, 'tempat': '', 'sumber': 'fa'}]}

SI = 'STADIUM SULTAN IBRAHIM, ISKANDAR PUTERI'
def afc(*b): return list(baris_afc((x, 'x\nas of 18 Aug 2026') for x in b))
def p(t, s='liga', lawan='X', piala='Liga Super'): return {'tarikh': t, 'masa': '', 'lawan': lawan, 'piala': piala, 'rumah': True, 'tempat': '', 'sumber': s}


class Uji(unittest.TestCase):
    def test_baris_liga(self):
        h = list(baris_mfl([
            ['TARIKH', 'NO.', 'LIGA PUSINGAN PERTAMA (LS1 – LS11)', 'VENUE', 'SEPAK MULA'],
            ["23 DISEMBER 2026, RABU", '42', "JOHOR DARUL TA'ZIM v SELANGOR FC", SI, '8.15 PM'],
            ['9 JANUARI 2027, SABTU', '76', 'KELANTAN RED WARRIOR FC v JOHOR DARUL TA’ZIM', 'STADIUM SULTAN MUHAMMAD KE-IV, KOTA BHARU', '9.00 PM'],
            ['10 JANUARI 2027, AHAD', '77', 'MELAKA FC v PENANG FC', 'STADIUM HANG JEBAT, MELAKA', '9.00 PM'],
            ['129', "JOHOR DARUL TA'ZIM v MELAKA FC", SI, 'TBC'],
        ], 'Liga Super', 'liga'))
        self.assertEqual(h, [
            {'tarikh': '2026-12-23', 'masa': '20:15', 'lawan': 'Selangor', 'piala': 'Liga Super', 'rumah': True, 'tempat': 'Stadium Sultan Ibrahim, Iskandar Puteri', 'sumber': 'liga'},
            {'tarikh': '2027-01-09', 'masa': '21:00', 'lawan': 'Kelantan Red Warrior', 'piala': 'Liga Super', 'rumah': False, 'tempat': 'Stadium Sultan Muhammad Ke-IV, Kota Bharu', 'sumber': 'liga'},
        ])

    def test_masa_belum_ditetapkan_dan_tengah_hari(self):
        b = lambda m: next(baris_mfl([['4 MEI 2027, SELASA', '1', "JOHOR DARUL TA'ZIM v PENANG FC", SI, m]], 'x', 'x'))['masa']
        self.assertEqual([b('TBC'), b('12.30 PM'), b('4.45 PM')], ['', '12:30', '16:45'])

    def test_tarikh_dua_susunan(self):
        self.assertEqual([tarikh('Jumaat, 3 April 2026'), tarikh('8 November 2026, Ahad'), tarikh('AKAN DIMAKLUMKAN KEMUDIAN'), tarikh('LS1')], ['2026-04-03', '2026-11-08', None, None])

    def test_acl_waktu_tempatan_jadi_waktu_malaysia(self):
        h = afc(['WEST'], ['Monday, 8 Feb 2027', 'A4', 'Pakhtakor (UZB)', 'vs', 'Esteghlal FC (IRN)', 'B1', '18:45', 'Pakhtakor Stadium'],
                ['EAST'], ['Tuesday, 9 Feb 2027', 'G2', 'Newcastle Jets FC (AUS)', 'vs', "Johor Darul Ta'zim FC (MAS)", 'H2', '18:45', 'Newcastle Stadium, Newcastle'])
        self.assertEqual([(x['tarikh'], x['masa'], x['lawan'], x['rumah'], x['per']) for x in h], [('2027-02-09', '15:45', 'Newcastle Jets', False, '2026-08-18')])

    def test_acl_tarikh_bercantum_dibawa_ke_bawah(self):
        h = afc(['EAST'], ['Tuesday, 16 Feb 2027', 'F1', 'Kashima Antlers (JPN)', 'vs', 'Ratchaburi FC (THA)', 'G4', '19:00', 'Kashima'],
                ['H2', "Johor Darul Ta'zim FC (MAS)", 'vs', 'Cong An Ha Noi FC (VIE)', 'E4', '18:00', 'Sultan Ibrahim Stadium, Iskandar Puteri'])
        self.assertEqual([(x['tarikh'], x['masa'], x['lawan'], x['rumah']) for x in h], [('2027-02-16', '18:00', 'Cong An Ha Noi', True)])

    def test_acl_tarikh_barat_tak_bocor_ke_timur(self):
        self.assertEqual(afc(['Monday, 8 Feb 2027', 'A4', 'A (UZB)', 'vs', 'B (IRN)', 'B1', '18:45', 'x'], ['EAST'], ['H2', "Johor Darul Ta'zim FC (MAS)", 'vs', 'C (VIE)', 'E4', '18:00', 'x']), [])

    def test_acl_zon_tak_dikenali_tak_diteka(self):
        h = afc(['Tuesday, 9 Mar 2027', 'A', 'Entah FC (XYZ)', 'vs', "Johor Darul Ta'zim FC (MAS)", 'H2', '19:00', 'Stadium'])
        self.assertEqual((h[0]['tarikh'], h[0]['masa']), ('2027-03-09', ''))

    def test_shopee_cup(self):
        o = {'@type': 'SportsEvent', 'startDate': '2027-03-04T19:00:00+07:00', 'eventStatus': 'https://schema.org/EventScheduled', 'homeTeam': {'name': 'Port'}, 'awayTeam': {'name': "Johor Darul Ta'zim"}, 'location': {'name': 'Thammasat Stadium'}}
        self.assertEqual(satu_asean([o]), {'tarikh': '2027-03-04', 'masa': '20:00', 'lawan': 'Port', 'piala': 'Shopee Cup', 'rumah': False, 'tempat': 'Thammasat Stadium', 'sumber': 'asean'})
        self.assertIsNone(satu_asean([{**o, 'eventStatus': 'https://schema.org/EventCancelled'}]))

    def test_pdf_terbaru_dan_musim_yang_sama(self):
        u = 'https://files.malaysianfootballleague.com/wp-content/uploads/'
        f = lambda d, n: {'date': d, 'source_url': u + n + '.pdf'}
        liga, piala = pilih_mfl([
            f('2026-12-16', 'JADUAL-PERLAWANAN-UNIFI-LIGA-SUPER-2026-2027-LS1-LS22-KEMASKINI-16122026'), f('2026-12-21', 'JADUAL-PERLAWANAN-UNIFI-LIGA-SUPER-2026-2027-LS1-LS22-KEMASKINI-21122026'),
            f('2026-10-12', 'JADUAL-PIALA-FA-2026-2027-PUSINGAN-SEPARUH-AKHIR-1-2-KEMASKINI-12102026'), f('2026-09-14', 'JADUAL-PIALA-FA-2026-2027-PUSINGAN-SUKU-AKHIR-1-2-KEMASKINI-14092026'), f('2026-09-21', 'JADUAL-PIALA-FA-2026-2027-PUSINGAN-SUKU-AKHIR-1-2-KEMASKINI-21092026'),
            f('2026-03-12', 'JADUAL-PERTANDINGAN-PIALA-MALAYSIA-2025-2026-SEPARUH-AKHIR-1-2-KEMASKINI-12032026'), f('2026-03-12', 'JADUAL-PERTANDINGAN-MFL-CHALLENGE-CUP-2025-2026-PERLAWANAN-AKHIR-1-2-KEMASKINI-12032026')])
        self.assertTrue(liga.endswith('21122026.pdf'))
        self.assertEqual([(a, c[-12:]) for a, _, c in piala], [('PIALA-FA', '12102026.pdf'), ('PIALA-FA', '21092026.pdf')])

    def test_sumber_gagal_kekalkan_yang_lama(self):
        lama = [p('2027-02-09', 'afc'), p('2027-01-19')]
        h = gabung(lama, {'liga': [p('2027-01-20')], 'fa': [p('2027-01-16', 'fa')]}, '2027-01-01')
        self.assertEqual([(x['tarikh'], x['sumber']) for x in h], [('2027-01-16', 'fa'), ('2027-01-20', 'liga'), ('2027-02-09', 'afc')])

    def test_yang_sudah_dimainkan_kekal_tetapi_yang_ditunda_tak_berganda(self):
        lama = [p('2026-12-01', 'afc', 'Daejeon'), p('2026-12-23', 'liga', 'Selangor')]
        h = gabung(lama, {'afc': [p('2027-02-09', 'afc', 'Jets')], 'liga': [p('2027-01-05', 'liga', 'Selangor')], 'fa': [p('2027-01-16', 'fa')]}, '2026-12-30')
        self.assertEqual([x['tarikh'] for x in h], ['2026-12-01', '2027-01-05', '2027-01-16', '2027-02-09'])

    def test_final_fa_ditambah_sehingga_ada_jadual_rasmi(self):
        self.assertEqual([x['piala'] for x in gabung([], {'fa': [p('2026-11-08', 'fa')]}, '2027-01-01')], ['Liga Super', 'Final Piala FA'])
        self.assertEqual(len(gabung([], {'fa': [p('2027-01-17', 'fa')]}, '2027-01-01')), 1)

    def test_tukar_pasukan_membuang_jadual_lama_walaupun_sumber_gagal(self):
        def gagal(_): raise ValueError('rosak')
        with tempfile.TemporaryDirectory() as d, patch.object(bola, 'FAIL', Path(d, 'bola.json')), patch.object(bola, 'ambil', return_value=b'[]'), patch.dict(bola.SUMBER, {'liga': gagal, 'fa': lambda _: [p('2027-01-20', 'fa')]}):
            tarikh = lambda: [x['tarikh'] for x in json.loads(bola.FAIL.read_text('utf8'))['perlawanan']]
            for pasukan, hasil in (('JDT', ['2027-02-01', '2027-01-20']), ('Selangor', ['2027-01-20'])):
                bola.FAIL.write_text(json.dumps({'pasukan': pasukan, 'perlawanan': [p('2027-02-01'), p('2027-02-02', 'afc')]}), 'utf8')
                self.assertFalse(bola.jalan())
                self.assertEqual(sorted(tarikh()), sorted(hasil))

    def test_nama(self):
        self.assertEqual([nama('DPMM FC'), nama('KUALA LUMPUR CITY FC'), nama('Newcastle Jets FC (AUS)')], ['DPMM', 'Kuala Lumpur City', 'Newcastle Jets'])


if __name__ == '__main__': unittest.main()
