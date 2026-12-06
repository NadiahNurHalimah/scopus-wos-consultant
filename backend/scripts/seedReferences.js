/**
 * scripts/seedReferences.js
 * Mengisi 15 contoh referensi paper & jurnal target (Scopus Q1–Q4 & Web of Science SCIE/SSCI/ESCI)
 * lintas 5 bidang (Informatika, Ekonomi, Pendidikan, Kesehatan, Teknik) serta 3 artikel edukasi awal.
 * Idempoten — aman dijalankan berulang kali.
 * Jalankan: npm run seed:references
 */

require('dotenv').config({ quiet: true });
const pool = require('../src/config/db');

const SAMPLE_REFERENCES = [
  // ─── INFORMATIKA (3) ────────────────────────────────────────────────────────
  {
    uuid: '11111111-1001-4000-8000-000000000001',
    entry_type: 'paper_review',
    title: 'Explainable Deep Learning for Early Detection of Diabetic Retinopathy in Primary Care Settings',
    journal_name: 'IEEE Access',
    publisher: 'IEEE',
    issn: '2169-3536',
    index_type: 'Both',
    quartile_edition: 'Q1',
    subject_area: 'Informatika',
    access_model: 'Open Access',
    review_duration_est: '4–8 minggu',
    doi_or_url: 'https://ieeexplore.ieee.org/xpl/RecentIssue.jsp?punumber=6287639',
    published_date: '2026-08-15',
    structure_json: {
      background: 'Skrining retinopati diabetik di fasilitas kesehatan primer sering terkendala keterbatasan dokter spesialis mata serta minimnya transparansi model kecerdasan buatan konvensional.',
      objective: 'Mengembangkan arsitektur Vision Transformer ringan yang dilengkapi visualisasi Grad-CAM++ terverifikasi klinis untuk klasifikasi tingkat keparahan retinopati.',
      methods: 'Evaluasi lintas-dataset pada 42.000 citra fundus menggunakan validasi silang 5-fold, kalibrasi probabilitas, dan uji kegunaan oleh 12 klinisi.',
      results: 'Model mencapai AUC 0,964 dengan latensi inferensi 38 ms per citra serta meningkatkan kesepakatan diagnosis klinisi sebesar 14,2%.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000002',
    entry_type: 'target_journal',
    title: 'Panduan Profil & Scope Jurnal: Expert Systems with Applications (AI & Sistem Cerdas)',
    journal_name: 'Expert Systems with Applications',
    publisher: 'Elsevier',
    issn: '0957-4174',
    index_type: 'Both',
    quartile_edition: 'SCIE',
    subject_area: 'Informatika',
    access_model: 'Hybrid',
    review_duration_est: '10–16 minggu',
    doi_or_url: 'https://www.sciencedirect.com/journal/expert-systems-with-applications',
    published_date: '2026-07-20',
    structure_json: {
      background: 'Jurnal bereputasi tinggi di bidang sistem pakar dan pembelajaran mesin terapan dengan standar ketat pada kebaruan algoritma dan eksperimen komparatif.',
      objective: 'Memetakan kriteria penerimaan naskah agar peneliti informatika menghindari desk-rejection terkait kurangnya baseline mutakhir.',
      methods: 'Wajib menyertakan studi ablasi, uji signifikansi statistik (Friedman/Wilcoxon), kompleksitas komputasi, dan repositori kode yang dapat direproduksi.',
      results: 'Naskah dengan validasi pada minimal 3 benchmark publik dan pembahasan implikasi praktis memiliki peluang review tahap pertama jauh lebih tinggi.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000003',
    entry_type: 'paper_review',
    title: 'Lightweight Blockchain-Assisted Authentication Protocol for Low-Power Agricultural IoT Nodes',
    journal_name: 'Indonesian Journal of Electrical Engineering and Computer Science',
    publisher: 'IAES',
    issn: '2502-4752',
    index_type: 'Scopus',
    quartile_edition: 'Q3',
    subject_area: 'Informatika',
    access_model: 'Open Access',
    review_duration_est: '8–14 minggu',
    doi_or_url: 'https://ijeecs.iaescore.com/',
    published_date: '2026-06-10',
    structure_json: {
      background: 'Perangkat IoT pertanian pintar memiliki daya komputasi terbatas sehingga rentan terhadap serangan spoofing dan kebocoran data sensor.',
      objective: 'Merancang protokol autentikasi kriptografi kurva eliptik ringan berbasis konsorsium blockchain untuk jaringan sensor berdaya rendah.',
      methods: 'Analisis keamanan formal menggunakan AVISPA dan simulasi konsumsi energi pada perangkat ESP32 dengan skenario 200 node aktif.',
      results: 'Overhead komunikasi turun 31% dibanding skema berbasis RSA sambil mempertahankan ketahanan penuh terhadap serangan replay dan MITM.',
    },
  },

  // ─── EKONOMI (3) ────────────────────────────────────────────────────────────
  {
    uuid: '11111111-1001-4000-8000-000000000004',
    entry_type: 'paper_review',
    title: 'Green Finance Adoption and SME Resilience in Emerging ASEAN Economies: A Dynamic Panel Analysis',
    journal_name: 'Journal of Cleaner Production',
    publisher: 'Elsevier',
    issn: '0959-6526',
    index_type: 'Both',
    quartile_edition: 'Q1',
    subject_area: 'Ekonomi',
    access_model: 'Hybrid',
    review_duration_est: '12–18 minggu',
    doi_or_url: 'https://www.sciencedirect.com/journal/journal-of-cleaner-production',
    published_date: '2026-09-02',
    structure_json: {
      background: 'Transisi pembiayaan hijau bagi UMKM di negara berkembang ASEAN masih menghadapi hambatan biaya kepatuhan dan asimetri informasi ESG.',
      objective: 'Mengukur dampak akses kredit hijau terhadap profitabilitas dan ketahanan arus kas UMKM selama periode ketidakpastian makroekonomi.',
      methods: 'Estimasi System GMM dua tahap pada data panel 1.850 UMKM di lima negara ASEAN periode 2018–2025 dengan uji ketahanan endogenitas.',
      results: 'Adopsi pembiayaan hijau berkorelasi positif signifikan terhadap pertumbuhan margin operasional (+6,8%) dalam horizon 24 bulan.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000005',
    entry_type: 'target_journal',
    title: 'Profil Jurnal Target: Cogent Economics & Finance (Kebijakan Fiskal, Keuangan & Pembangunan)',
    journal_name: 'Cogent Economics & Finance',
    publisher: 'Taylor & Francis',
    issn: '2332-2039',
    index_type: 'Both',
    quartile_edition: 'ESCI',
    subject_area: 'Ekonomi',
    access_model: 'Open Access',
    review_duration_est: '8–12 minggu',
    doi_or_url: 'https://www.tandfonline.com/journals/oaef20',
    published_date: '2026-07-05',
    structure_json: {
      background: 'Jurnal open-access bereputasi di bawah Taylor & Francis yang ramah terhadap riset empiris ekonomi negara berkembang dengan kerangka metodologi kuat.',
      objective: 'Memberikan acuan struktur naskah ekonomi terapan agar memenuhi ekspektasi editor terkait kontribusi kebijakan dan ketepatan ekonometrika.',
      methods: 'Menuntut pemaparan strategi identifikasi kausal, uji diagnostik residual, dan tabel statistik deskriptif yang transparan.',
      results: 'Sangat cocok untuk dosen dan kandidat doktor bidang ekonomi pembangunan, keuangan syariah, dan manajemen bisnis.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000006',
    entry_type: 'paper_review',
    title: 'Digital Payment Literacy and Financial Inclusion Among Rural Micro-Entrepreneurs in Indonesia',
    journal_name: 'Journal of Risk and Financial Management',
    publisher: 'MDPI',
    issn: '1911-8074',
    index_type: 'Scopus',
    quartile_edition: 'Q2',
    subject_area: 'Ekonomi',
    access_model: 'Open Access',
    review_duration_est: '4–7 minggu',
    doi_or_url: 'https://www.mdpi.com/journal/jrfm',
    published_date: '2026-05-19',
    structure_json: {
      background: 'Penetrasi QRIS di wilayah pedesaan meningkat pesat, namun pemanfaatannya untuk pencatatan keuangan dan akses modal formal masih rendah.',
      objective: 'Menganalisis peran mediasi literasi pembayaran digital dalam mendorong inklusi kredit mikro formal.',
      methods: 'Survei bertingkat terhadap 640 pelaku usaha mikro di 6 provinsi menggunakan pemodelan PLS-SEM dan analisis multigroup.',
      results: 'Literasi keamanan transaksi memediasi 44% pengaruh adopsi dompet digital terhadap keberhasilan pengajuan pembiayaan usaha.',
    },
  },

  // ─── PENDIDIKAN (3) ─────────────────────────────────────────────────────────
  {
    uuid: '11111111-1001-4000-8000-000000000007',
    entry_type: 'paper_review',
    title: 'Generative AI Scaffolding in Academic Writing Courses: Effects on Critical Thinking and Originality',
    journal_name: 'Computers & Education',
    publisher: 'Elsevier',
    issn: '0360-1315',
    index_type: 'Both',
    quartile_edition: 'SSCI',
    subject_area: 'Pendidikan',
    access_model: 'Hybrid',
    review_duration_est: '12–20 minggu',
    doi_or_url: 'https://www.sciencedirect.com/journal/computers-and-education',
    published_date: '2026-09-12',
    structure_json: {
      background: 'Penggunaan AI generatif di perguruan tinggi memicu perdebatan antara peningkatan produktivitas menulis dan risiko penurunan nalar kritis mahasiswa.',
      objective: 'Menguji efektivitas desain scaffolding berbasis rubrik reflektif saat mahasiswa menggunakan asisten AI dalam penulisan ilmiah.',
      methods: 'Eksperimen kuasi dengan desain pretest-posttest kelompok kontrol melibatkan 284 mahasiswa pascasarjana selama satu semester.',
      results: 'Kelompok dengan scaffolding reflektif memperoleh skor argumentasi kritis 21% lebih tinggi tanpa peningkatan skor plagiarisme.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000008',
    entry_type: 'paper_review',
    title: 'Project-Based STEM Integration and Computational Thinking Readiness Among Secondary Teachers',
    journal_name: 'International Journal of Instruction',
    publisher: 'Gate Association for Teaching and Education',
    issn: '1694-609X',
    index_type: 'Scopus',
    quartile_edition: 'Q2',
    subject_area: 'Pendidikan',
    access_model: 'Open Access',
    review_duration_est: '10–16 minggu',
    doi_or_url: 'https://www.e-iji.net/',
    published_date: '2026-06-28',
    structure_json: {
      background: 'Kurikulum nasional menekankan berpikir komputasional, tetapi kesiapan pedagogis guru sekolah menengah di luar jurusan TIK masih bervariasi.',
      objective: 'Mengidentifikasi faktor kompetensi TPACK yang paling memengaruhi keberhasilan integrasi STEM berbasis proyek di kelas.',
      methods: 'Pendekatan explanatory sequential mixed-methods pada 410 guru sains dan matematika diikuti wawancara mendalam 24 partisipan.',
      results: 'Komunitas praktik antar-guru dan modul proyek kontekstual menjadi prediktor terkuat keberlanjutan inovasi pembelajaran.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000009',
    entry_type: 'target_journal',
    title: 'Profil Jurnal Target: Journal of Pedagogical Research (Inovasi Pembelajaran & Kurikulum)',
    journal_name: 'Journal of Pedagogical Research',
    publisher: 'JPR Editorial',
    issn: '2602-3717',
    index_type: 'Scopus',
    quartile_edition: 'Q4',
    subject_area: 'Pendidikan',
    access_model: 'Open Access',
    review_duration_est: '8–12 minggu',
    doi_or_url: 'https://www.ijopr.com/',
    published_date: '2026-04-14',
    structure_json: {
      background: 'Jurnal akses terbuka tanpa APC tinggi yang banyak diminati peneliti pendidikan di Asia Tenggara untuk publikasi Scopus perdana.',
      objective: 'Menyajikan panduan kelayakan naskah pendidikan kualitatif maupun kuantitatif agar lolos penyaringan editorial.',
      methods: 'Fokus pada kejelasan instrumen validitas-reliabilitas, persetujuan etik penelitian, serta keterkaitan dengan literatur internasional terkini.',
      results: 'Cocok sebagai target realistis bagi mahasiswa magister/doktor pendidikan yang membutuhkan kepastian timeline review.',
    },
  },

  // ─── KESEHATAN (3) ──────────────────────────────────────────────────────────
  {
    uuid: '11111111-1001-4000-8000-000000000010',
    entry_type: 'paper_review',
    title: 'Community-Based Telemonitoring for Hypertension Control in Rural Southeast Asia: A Cluster RCT',
    journal_name: 'BMC Public Health',
    publisher: 'Springer Nature',
    issn: '1471-2458',
    index_type: 'Both',
    quartile_edition: 'Q1',
    subject_area: 'Kesehatan',
    access_model: 'Open Access',
    review_duration_est: '10–16 minggu',
    doi_or_url: 'https://bmcpublichealth.biomedcentral.com/',
    published_date: '2026-08-29',
    structure_json: {
      background: 'Tingkat kepatuhan pengobatan hipertensi di wilayah pedesaan masih di bawah 40% akibat jarak fasilitas kesehatan dan minimnya pemantauan berkala.',
      objective: 'Mengevaluasi efektivitas telemonitoring tekanan darah berbasis kader kesehatan desa terhadap penurunan tekanan darah sistolik.',
      methods: 'Uji acak klaster (cluster RCT) pada 24 puskesmas yang melibatkan 1.120 pasien selama 12 bulan mengikuti pedoman pelaporan CONSORT.',
      results: 'Kelompok intervensi mengalami penurunan tekanan sistolik rata-rata 9,4 mmHg lebih besar dibanding perawatan standar (p < 0,001).',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000011',
    entry_type: 'paper_review',
    title: 'Determinants of Stunting Reduction in Post-Pandemic Maternal Nutrition Programs: A Multi-Level Study',
    journal_name: 'PLOS ONE',
    publisher: 'PLOS',
    issn: '1932-6203',
    index_type: 'Both',
    quartile_edition: 'SCIE',
    subject_area: 'Kesehatan',
    access_model: 'Open Access',
    review_duration_est: '8–14 minggu',
    doi_or_url: 'https://journals.plos.org/plosone/',
    published_date: '2026-07-08',
    structure_json: {
      background: 'Prevalensi stunting dipengaruhi interaksi faktor rumah tangga, sanitasi lingkungan, dan kapasitas layanan antenatal di tingkat kabupaten.',
      objective: 'Memisahkan kontribusi determinan individu dan kontekstual wilayah terhadap keberhasilan penurunan stunting balita.',
      methods: 'Regresi logistik bertingkat (multilevel logistic regression) pada 18.400 data survei kesehatan ibu dan anak nasional dengan pelaporan STROBE.',
      results: 'Kepatuhan suplementasi zat besi ibu hamil dan akses air layak minum secara bersama menjelaskan 38% variasi penurunan antar-wilayah.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000012',
    entry_type: 'target_journal',
    title: 'Profil Jurnal Target: Kesmas: Jurnal Kesehatan Masyarakat Nasional (Epidemiologi & Kebijakan)',
    journal_name: 'Kesmas: Jurnal Kesehatan Masyarakat Nasional',
    publisher: 'Universitas Indonesia',
    issn: '1907-7505',
    index_type: 'Scopus',
    quartile_edition: 'Q3',
    subject_area: 'Kesehatan',
    access_model: 'Open Access',
    review_duration_est: '10–16 minggu',
    doi_or_url: 'https://journal.fkm.ui.ac.id/kesmas',
    published_date: '2026-05-03',
    structure_json: {
      background: 'Jurnal kesehatan masyarakat bereputasi terindeks Scopus di Indonesia yang menyoroti isu epidemiologi, gizi, K3, dan kebijakan kesehatan.',
      objective: 'Membantu penulis kesehatan menyiapkan nomor kelaikan etik (ethical clearance) dan pelaporan statistik sesuai standar editorial.',
      methods: 'Wajib menyertakan bukti persetujuan komite etik, desain sampling yang jelas, serta keterbaruan pustaka 5 tahun terakhir minimal 80%.',
      results: 'Menjadi rujukan strategis untuk publikasi riset kesehatan masyarakat berbasis populasi Indonesia yang terindeks Scopus.',
    },
  },

  // ─── TEKNIK (3) ─────────────────────────────────────────────────────────────
  {
    uuid: '11111111-1001-4000-8000-000000000013',
    entry_type: 'paper_review',
    title: 'Geopolymer Concrete Incorporating Palm Oil Fuel Ash: Mechanical Performance and Lifecycle Carbon Footprint',
    journal_name: 'Construction and Building Materials',
    publisher: 'Elsevier',
    issn: '0950-0618',
    index_type: 'Both',
    quartile_edition: 'Q1',
    subject_area: 'Teknik',
    access_model: 'Hybrid',
    review_duration_est: '8–14 minggu',
    doi_or_url: 'https://www.sciencedirect.com/journal/construction-and-building-materials',
    published_date: '2026-09-08',
    structure_json: {
      background: 'Industri semen Portland menyumbang hampir 8% emisi CO2 global, sementara limbah abu cangkang sawit di Asia Tenggara belum termanfaatkan optimal.',
      objective: 'Mengoptimalkan rasio aktivator alkali pada beton geopolimer berbasis POFA untuk mencapai kuat tekan struktural sekaligus menurunkan emisi karbon.',
      methods: 'Pengujian kuat tekan, karakterisasi mikrostruktur SEM-EDS dan XRD, serta Life Cycle Assessment (cradle-to-gate) sesuai ISO 14040.',
      results: 'Formulasi optimal mencapai kuat tekan 54,6 MPa pada umur 28 hari dengan pengurangan jejak karbon sebesar 47% dibanding beton OPC.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000014',
    entry_type: 'paper_review',
    title: 'Hybrid Solar-Biomass Microgrid Optimization for Off-Grid Archipelagic Electrification',
    journal_name: 'Energy Reports',
    publisher: 'Elsevier',
    issn: '2352-4847',
    index_type: 'Both',
    quartile_edition: 'Q2',
    subject_area: 'Teknik',
    access_model: 'Open Access',
    review_duration_est: '6–10 minggu',
    doi_or_url: 'https://www.sciencedirect.com/journal/energy-reports',
    published_date: '2026-06-22',
    structure_json: {
      background: 'Elektrifikasi pulau terluar masih bergantung pada generator diesel berbiaya tinggi dan rentan gangguan pasokan bahan bakar.',
      objective: 'Menentukan konfigurasi optimal microgrid hibrida surya-biomassa-baterai dengan biaya energi (LCOE) terendah dan keandalan pasokan tinggi.',
      methods: 'Optimasi multi-objektif NSGA-II dipadukan simulasi beban per jam selama 8.760 jam dengan analisis sensitivitas harga biomassa lokal.',
      results: 'Sistem hibrida menurunkan LCOE sebesar 34% dibanding diesel murni dengan Loss of Power Supply Probability di bawah 0,8%.',
    },
  },
  {
    uuid: '11111111-1001-4000-8000-000000000015',
    entry_type: 'target_journal',
    title: 'Profil Jurnal Target: International Journal of Technology (IJTech — Rekayasa Multidisiplin)',
    journal_name: 'International Journal of Technology',
    publisher: 'Faculty of Engineering, Universitas Indonesia',
    issn: '2086-9614',
    index_type: 'Both',
    quartile_edition: 'Q2',
    subject_area: 'Teknik',
    access_model: 'Open Access',
    review_duration_est: '10–18 minggu',
    doi_or_url: 'https://ijtech.eng.ui.ac.id/',
    published_date: '2026-04-27',
    structure_json: {
      background: 'Jurnal teknik multidisiplin terkemuka di Asia Tenggara yang terindeks Scopus dan Web of Science (ESCI) dengan cakupan teknik sipil, mesin, kimia, dan elektro.',
      objective: 'Memetakan struktur artikel eksperimental dan simulasi rekayasa yang paling sesuai dengan ekspektasi dewan editor IJTech.',
      methods: 'Menekankan validasi eksperimental terhadap model numerik, analisis kesalahan/ketidakpastian pengukuran, serta perbandingan kuantitatif dengan studi terdahulu.',
      results: 'Pilihan utama bagi peneliti teknik Indonesia yang mengincar jurnal Q2 bereputasi dengan biaya publikasi yang kompetitif.',
    },
  },
];

const SAMPLE_ARTICLES = [
  {
    category: 'Strategi Publikasi',
    slug: 'strategi-menghindari-desk-rejection-jurnal-scopus-q1-q2',
    title_id: '7 Strategi Terbukti Menghindari Desk Rejection di Jurnal Scopus Q1 dan Q2',
    title_en: '7 Proven Strategies to Avoid Desk Rejection in Scopus Q1 and Q2 Journals',
    excerpt_id: 'Lebih dari 60% naskah ditolak di meja editor sebelum masuk tahap peer-review. Pelajari pola kesalahan paling umum dan cara mengatasinya sejak penyusunan abstrak hingga cover letter.',
    excerpt_en: 'Over 60% of manuscripts are rejected by editors before peer review. Learn the most common pitfalls and how to address them from abstract framing to cover letters.',
    content_id: `Desk rejection adalah penolakan awal oleh Chief Editor atau Associate Editor sebelum naskah dikirimkan kepada reviewer independen. Bagi peneliti yang menargetkan jurnal Scopus Q1 dan Q2, memahami cara editor menyaring naskah dalam 10 menit pertama merupakan kunci utama.

1. Kesesuaian Aims & Scope yang Presisi
Kesalahan terbesar penulis adalah memilih jurnal hanya berdasarkan nama umum bidang ilmu. Periksa minimal 10 artikel terbaru yang terbit pada jurnal sasaran dalam 12 bulan terakhir. Pastikan topik, skala dataset, dan pendekatan metodologis Anda selaras dengan arah riset jurnal tersebut.

2. Artikulasi Research Gap dan Kebaruan (Novelty) di Pendahuluan
Editor mencari jawaban jelas atas tiga pertanyaan: masalah apa yang belum terpecahkan, mengapa pendekatan terdahulu tidak cukup, dan kontribusi spesifik apa yang ditawarkan studi Anda. Hindari daftar pustaka yang sekadar merangkum penelitian lama tanpa sintesis kritis.

3. Judul dan Abstrak Terstruktur
Abstrak adalah jendela pertama naskah Anda. Pastikan abstrak memuat konteks singkat, tujuan terukur, metode utama, angka temuan kunci, serta implikasi ilmiah atau praktis.

4. Ketangguhan Metodologi dan Reproduksibilitas
Untuk riset empiris maupun eksperimental, cantumkan ukuran sampel yang terjustifikasi, uji ketahanan (robustness check) atau studi ablasi, serta standar pelaporan internasional (PRISMA, CONSORT, STROBE, atau panduan replikasi kode).

5. Kualitas Bahasa Inggris Akademik
Tata bahasa yang kaku atau terjemahan literal sering kali membuat argumen ilmiah yang sebenarnya kuat menjadi sulit dipahami. Lakukan penyuntingan bahasa akademik sebelum submit.

6. Kepatuhan Penuh pada Guide for Authors
Gaya sitasi, batas jumlah kata, resolusi gambar (minimal 300 DPI), serta pernyataan etik dan konflik kepentingan mencerminkan keseriusan peneliti.

7. Cover Letter yang Menjual Nilai Ilmiah
Jangan sekadar menyalin abstrak ke dalam cover letter. Jelaskan secara ringkas mengapa pembaca jurnal tersebut perlu membaca artikel Anda sekarang.`,
    content_en: `Desk rejection occurs when a Chief Editor or Associate Editor rejects a submission before sending it out for external peer review. For scholars targeting Scopus Q1 and Q2 journals, understanding how editors screen manuscripts in the first 10 minutes is essential.

1. Precise Aims & Scope Alignment
One of the most frequent mistakes is selecting a journal solely by its broad discipline name. Review at least 10 papers published in your target journal over the past 12 months to verify alignment in topic, scale, and methodological rigor.

2. Clear Research Gap and Novelty Framing
Editors immediately look for three elements in the Introduction: what remains unsolved, why prior approaches fall short, and what distinct contribution your study delivers. Synthesize prior literature critically rather than listing summaries.

3. Crisp Title and Structured Abstract
Your abstract is the primary screening tool. Include concise background, measurable objectives, core methodology, key quantitative or qualitative findings, and broader scholarly implications.

4. Methodological Rigor and Reproducibility
Justify sample sizes, include robustness checks or ablation studies, and adhere to internationally recognized reporting guidelines such as PRISMA, CONSORT, or STROBE.

5. Academic English Clarity
Literal translations or awkward phrasing obscure strong scientific arguments. Professional academic proofreading significantly improves first-impression readability.

6. Strict Compliance with Guide for Authors
Accurate reference styling, word limits, high-resolution figures (300+ DPI), and ethics/conflict-of-interest statements signal scholarly professionalism.

7. Persuasive Cover Letter
Do not paste your abstract verbatim. Briefly highlight why your findings matter specifically to that journal's international readership.`,
  },
  {
    category: 'Pemetaan Jurnal',
    slug: 'perbedaan-scopus-dan-web-of-science-scie-ssci-esci',
    title_id: 'Memahami Perbedaan Scopus (Q1–Q4) dan Web of Science (SCIE, SSCI, ESCI) untuk Kenaikan Jabatan Akademik',
    title_en: 'Understanding Scopus (Q1–Q4) vs. Web of Science (SCIE, SSCI, ESCI) for Academic Promotion',
    excerpt_id: 'Bingung memilih antara jurnal terindeks Scopus atau Web of Science Core Collection? Simak perbedaan indikator SJR, CiteScore, Journal Impact Factor, dan relevansinya bagi dosen Indonesia.',
    excerpt_en: 'Deciding between Scopus and Web of Science Core Collection? Explore key differences across SJR, CiteScore, Journal Impact Factor, and academic evaluation standards.',
    content_id: `Bagi dosen, peneliti, dan mahasiswa doktoral, memilih basis data indeksasi yang tepat sangat menentukan kelancaran syarat kelulusan maupun kenaikan jabatan fungsional akademik (Lektor Kepala hingga Guru Besar).

Apa Itu Scopus?
Scopus dikelola oleh Elsevier dan mengelompokkan jurnal ke dalam empat kuartil (Q1 hingga Q4) berdasarkan metrik seperti CiteScore dan Scimago Journal Rank (SJR). Cakupan Scopus sangat luas di berbagai rumpun ilmu dan memiliki ribuan jurnal internasional yang aktif menerima riset terapan maupun interdisipliner.

Apa Itu Web of Science (WoS) Core Collection?
Web of Science dikelola oleh Clarivate Analytics. Indeks utamanya meliputi:
- SCIE (Science Citation Index Expanded): Fokus pada sains, kedokteran, dan rekayasa.
- SSCI (Social Sciences Citation Index): Fokus pada ilmu sosial, ekonomi, hukum, dan pendidikan.
- AHCI (Arts & Humanities Citation Index): Fokus pada seni dan humaniora.
- ESCI (Emerging Sources Citation Index): Jurnal berkualitas tinggi yang sedang berkembang dan kini juga memperoleh Journal Impact Factor (JIF) pada Journal Citation Reports terbaru.

Cara Memilih Target yang Tepat
1. Pastikan syarat regulasi kampus/kementerian (misalnya syarat minimal SJR > 0,10 atau JIF pada SCIE/SSCI).
2. Verifikasi status aktif indeksasi langsung pada laman resmi Scopus Sources dan Master Journal List Clarivate untuk menghindari jurnal discontinued atau predator.
3. Cocokkan tenggat waktu Anda dengan rata-rata waktu review jurnal sasaran.`,
    content_en: `For lecturers, researchers, and doctoral candidates, choosing the right citation database directly affects graduation requirements and academic career progression.

What Is Scopus?
Managed by Elsevier, Scopus categorizes journals into four quartiles (Q1 to Q4) using indicators such as CiteScore and Scimago Journal Rank (SJR). Its broad disciplinary coverage makes it widely accessible for both applied and interdisciplinary scholarship.

What Is Web of Science (WoS) Core Collection?
Curated by Clarivate Analytics, its flagship indexes include:
- SCIE (Science Citation Index Expanded): Natural sciences, clinical medicine, and engineering.
- SSCI (Social Sciences Citation Index): Economics, education, management, and social sciences.
- AHCI (Arts & Humanities Citation Index): Arts and humanities disciplines.
- ESCI (Emerging Sources Citation Index): Peer-reviewed emerging journals that now also receive Journal Impact Factors (JIF) in the latest Journal Citation Reports.

How to Choose Your Target Journal
1. Check institutional or national accreditation thresholds (e.g., minimum SJR or SCIE/SSCI JIF requirements).
2. Always verify active indexing directly via Scopus Sources and Clarivate Master Journal List to avoid discontinued or predatory outlets.
3. Match your submission timeline against each journal's realistic peer-review turnaround.`,
  },
  {
    category: 'Revisi & Peer Review',
    slug: 'cara-menyusun-response-to-reviewers-major-revision',
    title_id: 'Panduan Menyusun Response to Reviewers yang Elegan Saat Mendapat Major Revision',
    title_en: 'How to Craft an Effective Point-by-Point Response to Reviewers After Major Revision',
    excerpt_id: 'Status Major Revision bukanlah kegagalan, melainkan peluang besar menuju Accepted. Ikuti kerangka tabel tanggapan poin-demi-poin yang disukai editor dan reviewer internasional.',
    excerpt_en: 'Receiving a Major Revision decision is a major opportunity toward acceptance. Follow this structured point-by-point response framework preferred by international editors and reviewers.',
    content_id: `Mendapatkan keputusan Major Revision sering kali membuat penulis cemas, padahal secara statistik sebagian besar naskah yang ditanggapi secara komprehensif dan tepat waktu pada tahap ini berakhir dengan status Accepted.

Prinsip Utama Menjawab Komentar Reviewer:
1. Jawab Setiap Poin Tanpa Terkecuali
Pecah komentar reviewer yang panjang menjadi poin-poin bernomor (R1.1, R1.2, dst.). Jangan pernah melewatkan komentar kecil seperti ketidakkonsistenan singkatan atau kejelasan sumbu grafik.

2. Gunakan Format Tabel Tiga Kolom
Susun dokumen Response Letter dalam tiga bagian jelas: (a) Komentar Asli Reviewer, (b) Tanggapan & Penjelasan Penulis secara sopan dan berbasis bukti, serta (c) Lokasi Perubahan (nomor halaman, baris, dan kutipan teks yang direvisi).

3. Tetap Profesional Saat Berbeda Pendapat
Jika permintaan reviewer berada di luar cakupan dataset Anda, sampaikan apresiasi terlebih dahulu, jelaskan keterbatasan secara objektif dengan dukungan literatur, lalu tambahkan poin tersebut pada sub-bab Limitations and Future Research.

4. Tandai Perubahan pada Naskah (Tracked Changes)
Sertakan dua berkas saat resubmit: versi bersih (clean manuscript) dan versi bertanda warna/track changes agar reviewer dapat memverifikasi perbaikan dalam hitungan menit.`,
    content_en: `Receiving a Major Revision decision can feel daunting, yet statistically a large proportion of manuscripts that receive thorough, timely, and well-structured revisions ultimately achieve acceptance.

Core Principles for Addressing Reviewer Feedback:
1. Address Every Single Comment
Break long paragraphs from reviewers into numbered items (R1.1, R1.2, etc.). Never skip minor remarks regarding terminology consistency, figure labels, or formatting.

2. Use a Clear Point-by-Point Structure
Present each response with three components: (a) Original Reviewer Comment, (b) Polite, Evidence-Backed Author Response, and (c) Exact Revision Location (page/line numbers and excerpted revised text).

3. Handle Disagreements Professionally
When a requested additional experiment lies outside your dataset scope, thank the reviewer, explain the constraint objectively with supporting literature, and transparently add the point to your Limitations and Future Research section.

4. Provide Both Marked and Clean Versions
Upload a highlighted/track-changes manuscript alongside a clean version so reviewers can verify every update effortlessly.`,
  },
];

async function seed() {
  console.log('=== SEED REFERENSI JURNAL (15) & ARTIKEL EDUKASI (3) ===');

  const [admins] = await pool.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1");
  const adminId = admins.length > 0 ? admins[0].id : null;

  for (const ref of SAMPLE_REFERENCES) {
    await pool.query(
      `INSERT INTO journal_references
         (uuid, entry_type, title, journal_name, publisher, issn, index_type,
          quartile_edition, subject_area, access_model, review_duration_est,
          doi_or_url, structure_json, published_date, is_published, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
       ON DUPLICATE KEY UPDATE
         entry_type = VALUES(entry_type),
         title = VALUES(title),
         journal_name = VALUES(journal_name),
         publisher = VALUES(publisher),
         issn = VALUES(issn),
         index_type = VALUES(index_type),
         quartile_edition = VALUES(quartile_edition),
         subject_area = VALUES(subject_area),
         access_model = VALUES(access_model),
         review_duration_est = VALUES(review_duration_est),
         doi_or_url = VALUES(doi_or_url),
         structure_json = VALUES(structure_json),
         published_date = VALUES(published_date),
         is_published = VALUES(is_published)`,
      [
        ref.uuid,
        ref.entry_type,
        ref.title,
        ref.journal_name,
        ref.publisher,
        ref.issn,
        ref.index_type,
        ref.quartile_edition,
        ref.subject_area,
        ref.access_model,
        ref.review_duration_est,
        ref.doi_or_url,
        JSON.stringify(ref.structure_json),
        ref.published_date,
        adminId,
      ]
    );
  }
  console.log(`✓ ${SAMPLE_REFERENCES.length} referensi paper & jurnal Scopus/WoS berhasil di-seed.`);

  for (const art of SAMPLE_ARTICLES) {
    await pool.query(
      `INSERT INTO articles
         (author_id, category, title_id, title_en, slug, excerpt_id, excerpt_en,
          content_id, content_en, is_published, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())
       ON DUPLICATE KEY UPDATE
         category = VALUES(category),
         title_id = VALUES(title_id),
         title_en = VALUES(title_en),
         excerpt_id = VALUES(excerpt_id),
         excerpt_en = VALUES(excerpt_en),
         content_id = VALUES(content_id),
         content_en = VALUES(content_en),
         is_published = VALUES(is_published)`,
      [
        adminId,
        art.category,
        art.title_id,
        art.title_en,
        art.slug,
        art.excerpt_id,
        art.excerpt_en,
        art.content_id,
        art.content_en,
      ]
    );
  }
  console.log(`✓ ${SAMPLE_ARTICLES.length} artikel edukasi dwibahasa berhasil di-seed.`);

  await pool.end();
  console.log('=== SEED REFERENSI & ARTIKEL SELESAI ===');
}

seed().catch((err) => {
  console.error('[SEED REFERENCES ERROR]:', err);
  process.exit(1);
});

