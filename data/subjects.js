(() => {
  'use strict';

  const SUBJECT_KEY = 'hcung_active_subject_v1';

  const SUBJECT_META = {
    tienganh: { id: 'tienganh', name: 'Tiếng Anh', icon: '🇬🇧', subtitle: 'Tiếng Anh 12 — Ôn tập HK1' },
    lichsu: { id: 'lichsu', name: 'Lịch sử', icon: '📜', subtitle: 'Lịch sử 12 — Ôn tập HK1' },
    dialy: { id: 'dialy', name: 'Địa lí', icon: '🌍', subtitle: 'Địa lí 12 — Ôn tập HK1' },
  };

  const EXTRA_SUBJECTS = {
    hoahoc: {
      mc: [
        {
          id: 'chem-mc-1',
          num: 'Câu 1 (Ester - Lipid)',
          part: 'Phần 1: Ester - Lipid',
          stem: 'Công thức phân tử của ethyl acetate là gì?',
          options: [
            { key: 'A', text: '$CH_3COOCH_3$' },
            { key: 'B', text: '$CH_3COOC_2H_5$' },
            { key: 'C', text: '$HCOOC_2H_5$' },
            { key: 'D', text: '$C_2H_5COOCH_3$' },
          ],
          answer: 'B',
          explanation: 'Ethyl acetate tạo từ acetic acid ($CH_3COOH$) và ethanol ($C_2H_5OH$) nên có công thức $CH_3COOC_2H_5$.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'chem-mc-2',
          num: 'Câu 2 (Carbohydrate)',
          part: 'Phần 2: Carbohydrate',
          stem: 'Chất nào sau đây thuộc loại disaccharide?',
          options: [
            { key: 'A', text: 'Glucose' },
            { key: 'B', text: 'Fructose' },
            { key: 'C', text: 'Saccharose' },
            { key: 'D', text: 'Tinh bột' },
          ],
          answer: 'C',
          explanation: 'Saccharose ($C_{12}H_{22}O_{11}$) là disaccharide; glucose và fructose là monosaccharide; tinh bột là polysaccharide.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'chem-mc-3',
          num: 'Câu 3 (Amine - Amino acid)',
          part: 'Phần 3: Hợp chất chứa Nitrogen',
          stem: 'Dung dịch chất nào sau đây làm quỳ tím chuyển sang màu xanh?',
          options: [
            { key: 'A', text: 'Aniline ($C_6H_5NH_2$)' },
            { key: 'B', text: 'Methylamine ($CH_3NH_2$)' },
            { key: 'C', text: 'Glycine ($H_2N-CH_2-COOH$)' },
            { key: 'D', text: 'Phenol ($C_6H_5OH$)' },
          ],
          answer: 'B',
          explanation: 'Methylamine là amine béo có tính base mạnh hơn $NH_3$ nên làm xanh quỳ tím ẩm.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'chem-mc-4',
          num: 'Câu 4 (Polymer)',
          part: 'Phần 4: Polymer',
          stem: 'Polymer nào sau đây được điều chế bằng phản ứng trùng ngưng?',
          options: [
            { key: 'A', text: 'Polyethylene (PE)' },
            { key: 'B', text: 'Poly(vinyl chloride) (PVC)' },
            { key: 'C', text: 'Nylon-6,6' },
            { key: 'D', text: 'Polystyrene (PS)' },
          ],
          answer: 'C',
          explanation: 'Nylon-6,6 được tổng hợp bằng phản ứng trùng ngưng giữa hexamethylenediamine và adipic acid.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'chem-mc-5',
          num: 'Câu 5 (Pin điện hóa)',
          part: 'Phần 5: Pin điện hóa & Điện phân',
          stem: 'Trong pin điện hóa Zn-Cu, ở cực âm (anode) xảy ra quá trình nào?',
          options: [
            { key: 'A', text: 'Oxi hóa Zn thành $Zn^{2+}$' },
            { key: 'B', text: 'Khử $Zn^{2+}$ thành Zn' },
            { key: 'C', text: 'Oxi hóa Cu thành $Cu^{2+}$' },
            { key: 'D', text: 'Khử $Cu^{2+}$ thành Cu' },
          ],
          answer: 'A',
          explanation: 'Zn có thế điện cực chuẩn nhỏ hơn Cu nên đóng vai trò anode (cực âm), xảy ra quá trình oxi hóa: $Zn \\rightarrow Zn^{2+} + 2e$.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'chem-mc-6',
          num: 'Câu 6 (Ester)',
          part: 'Phần 1: Ester - Lipid',
          stem: 'Thủy phân ester $CH_3COOCH_3$ trong dung dịch NaOH dư thu được muối nào?',
          options: [
            { key: 'A', text: '$HCOONa$' },
            { key: 'B', text: '$CH_3COONa$' },
            { key: 'C', text: '$C_2H_5COONa$' },
            { key: 'D', text: '$CH_3ONa$' },
          ],
          answer: 'B',
          explanation: '$CH_3COOCH_3 + NaOH \\xrightarrow{t^\\circ} CH_3COONa + CH_3OH$.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
      ],
      tf: [
        {
          id: 'chem-tf-1',
          num: 'Câu 1 (Ester)',
          part: 'Phần 1: Ester - Lipid',
          stem: 'Xét ester ethyl acetate ($CH_3COOC_2H_5$). Các phát biểu sau đúng hay sai?',
          statements: [
            { key: 'a', text: 'Ethyl acetate có mùi thơm dễ chịu của hoa quả chín.', isTrue: true },
            { key: 'b', text: 'Ethyl acetate tan rất tốt trong nước.', isTrue: false },
            { key: 'c', text: 'Phản ứng thủy phân ethyl acetate trong môi trường kiềm là phản ứng một chiều.', isTrue: true },
            { key: 'd', text: 'Phân tử khối của ethyl acetate là 88.', isTrue: true },
          ],
          explanations: [
            '• a) Đúng.',
            '• b) Sai: ester ít tan trong nước.',
            '• c) Đúng: phản ứng xà phòng hóa xảy ra một chiều.',
            '• d) Đúng: $M = 15 + 44 + 29 = 88$.',
          ],
        },
        {
          id: 'chem-tf-2',
          num: 'Câu 2 (Carbohydrate)',
          part: 'Phần 2: Carbohydrate',
          stem: 'Xét tính chất của glucose ($C_6H_{12}O_6$):',
          statements: [
            { key: 'a', text: 'Glucose có phản ứng tráng bạc với thuốc thử Tollens.', isTrue: true },
            { key: 'b', text: 'Glucose thuộc loại polysaccharide.', isTrue: false },
            { key: 'c', text: 'Dung dịch glucose hòa tan $Cu(OH)_2$ ở nhiệt độ thường tạo dung dịch xanh lam.', isTrue: true },
            { key: 'd', text: 'Glucose không tham gia phản ứng lên men rượu.', isTrue: false },
          ],
          explanations: [
            '• a) Đúng.',
            '• b) Sai: glucose là monosaccharide.',
            '• c) Đúng: tính chất của polyalcohol.',
            '• d) Sai: glucose lên men tạo ethanol và $CO_2$.',
          ],
        },
      ],
      sa: [
        {
          id: 'chem-sa-1',
          num: 'Câu 1 (Bài tập Ester)',
          part: 'Phần 1: Ester - Lipid',
          stem: 'Thủy phân hoàn toàn 8,8 gam ethyl acetate ($CH_3COOC_2H_5$, $M = 88$) bằng dung dịch NaOH vừa đủ. Khối lượng muối $CH_3COONa$ ($M = 82$) thu được là bao nhiêu gam?',
          given: '$n_{ester} = 8,8 / 88 = 0,1$ mol.',
          steps: [
            { label: 'Bước 1 — Tính số mol', text: '$n_{CH_3COOC_2H_5} = 8,8 / 88 = 0,1$ mol.' },
            { label: 'Bước 2 — Tính khối lượng muối', text: '$m = 0,1 \\times 82 = 8,2$ gam.' },
          ],
          answer: '8.2',
          solution: 'Khối lượng muối thu được là 8,2 gam.',
          explanations: [],
        },
        {
          id: 'chem-sa-2',
          num: 'Câu 2 (Carbohydrate)',
          part: 'Phần 2: Carbohydrate',
          stem: 'Cho 18 gam glucose ($M = 180$) tác dụng hết với lượng dư dung dịch $AgNO_3$ trong $NH_3$. Khối lượng Ag ($M = 108$) thu được là bao nhiêu gam?',
          given: '$n_{glucose} = 18 / 180 = 0,1$ mol; tỉ lệ $1 : 2$ Ag.',
          steps: [
            { label: 'Bước 1 — Số mol Ag', text: '$n_{Ag} = 2 \\times 0,1 = 0,2$ mol.' },
            { label: 'Bước 2 — Khối lượng Ag', text: '$m_{Ag} = 0,2 \\times 108 = 21,6$ gam.' },
          ],
          answer: '21.6',
          solution: 'Khối lượng Ag thu được là 21,6 gam.',
          explanations: [],
        },
      ],
    },

    sinhhoc: {
      mc: [
        {
          id: 'bio-mc-1',
          num: 'Câu 1 (Di truyền phân tử)',
          part: 'Phần 1: Cơ chế di truyền phân tử',
          stem: 'Trong quá trình nhân đôi DNA, enzyme nào trực tiếp lắp ráp các nucleotide tự do theo nguyên tắc bổ sung?',
          options: [
            { key: 'A', text: 'RNA polymerase' },
            { key: 'B', text: 'DNA polymerase' },
            { key: 'C', text: 'Ligase' },
            { key: 'D', text: 'Amylase' },
          ],
          answer: 'B',
          explanation: 'DNA polymerase xúc tác tổng hợp mạch DNA mới theo chiều $5\' \\rightarrow 3\'$.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'bio-mc-2',
          num: 'Câu 2 (Mã di truyền)',
          part: 'Phần 1: Cơ chế di truyền phân tử',
          stem: 'Bộ ba nào sau đây trên mRNA là mã mở đầu?',
          options: [
            { key: 'A', text: '$5\'\\text{UAA}3\'$' },
            { key: 'B', text: '$5\'\\text{UAG}3\'$' },
            { key: 'C', text: '$5\'\\text{AUG}3\'$' },
            { key: 'D', text: '$5\'\\text{UGA}3\'$' },
          ],
          answer: 'C',
          explanation: 'Bộ ba mở đầu là $5\'\\text{AUG}3\'$; ba bộ ba còn lại là mã kết thúc.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'bio-mc-3',
          num: 'Câu 3 (Operon Lac)',
          part: 'Phần 1: Điều hòa biểu hiện gene',
          stem: 'Trong mô hình Operon Lac ở vi khuẩn E. coli, vùng nào là nơi protein ức chế bám vào để ngăn cản phiên mã?',
          options: [
            { key: 'A', text: 'Vùng khởi động (P)' },
            { key: 'B', text: 'Vùng vận hành (O)' },
            { key: 'C', text: 'Nhóm gene cấu trúc (Z, Y, A)' },
            { key: 'D', text: 'Gene điều hòa (lacI)' },
          ],
          answer: 'B',
          explanation: 'Protein ức chế liên kết vào vùng vận hành (Operator - O) khi không có lactose.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'bio-mc-4',
          num: 'Câu 4 (Đột biến NST)',
          part: 'Phần 2: Di truyền nhiễm sắc thể',
          stem: 'Thể đột biến nào sau đây có bộ NST là $2n + 1$?',
          options: [
            { key: 'A', text: 'Thể một' },
            { key: 'B', text: 'Thể ba' },
            { key: 'C', text: 'Thể tam bội' },
            { key: 'D', text: 'Thể tứ bội' },
          ],
          answer: 'B',
          explanation: 'Thể ba có bộ NST $2n + 1$ (ví dụ hội chứng Down có 3 NST 21).',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'bio-mc-5',
          num: 'Câu 5 (Quy luật Mendel)',
          part: 'Phần 2: Quy luật di truyền',
          stem: 'Phép lai $Aa \\times Aa$ (trội hoàn toàn) cho tỉ lệ kiểu hình ở đời con là bao nhiêu?',
          options: [
            { key: 'A', text: '1 : 1' },
            { key: 'B', text: '3 : 1' },
            { key: 'C', text: '1 : 2 : 1' },
            { key: 'D', text: '9 : 3 : 3 : 1' },
          ],
          answer: 'B',
          explanation: 'Tỉ lệ kiểu gen 1 AA : 2 Aa : 1 aa → tỉ lệ kiểu hình 3 trội : 1 lặn.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'bio-mc-6',
          num: 'Câu 6 (Quần thể)',
          part: 'Phần 3: Di truyền quần thể',
          stem: 'Theo định luật Hardy-Weinberg, quần thể có cấu trúc di truyền cân bằng với 2 allele A (tần số $p$) và a (tần số $q$) thỏa mãn công thức nào?',
          options: [
            { key: 'A', text: '$p^2 AA + 2pq Aa + q^2 aa = 1$' },
            { key: 'B', text: '$p AA + q aa = 1$' },
            { key: 'C', text: '$p^2 AA + pq Aa + q^2 aa = 1$' },
            { key: 'D', text: '$2p^2 AA + 2q^2 aa = 1$' },
          ],
          answer: 'A',
          explanation: 'Công thức cân bằng Hardy-Weinberg là $p^2 AA + 2pq Aa + q^2 aa = 1$.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
      ],
      tf: [
        {
          id: 'bio-tf-1',
          num: 'Câu 1 (DNA & RNA)',
          part: 'Phần 1: Cơ chế di truyền phân tử',
          stem: 'Khi nói về cấu trúc và chức năng của DNA và mRNA, các phát biểu sau đúng hay sai?',
          statements: [
            { key: 'a', text: 'Đơn phân của DNA gồm 4 loại nucleotide: A, T, G, C.', isTrue: true },
            { key: 'b', text: 'mRNA có cấu trúc mạch kép xoắn đều.', isTrue: false },
            { key: 'c', text: 'Trong phân tử DNA mạch kép, luôn có $A = T$ và $G = C$.', isTrue: true },
            { key: 'd', text: 'Quá trình dịch mã diễn ra tại ribosome trong tế bào chất.', isTrue: true },
          ],
          explanations: [
            '• a) Đúng.',
            '• b) Sai: mRNA có cấu trúc mạch đơn.',
            '• c) Đúng: theo nguyên tắc bổ sung.',
            '• d) Đúng.',
          ],
        },
        {
          id: 'bio-tf-2',
          num: 'Câu 2 (Đột biến gene)',
          part: 'Phần 1: Cơ chế di truyền phân tử',
          stem: 'Xét các phát biểu về đột biến gene:',
          statements: [
            { key: 'a', text: 'Đột biến gene là những biến đổi trong cấu trúc của gene.', isTrue: true },
            { key: 'b', text: 'Mọi đột biến gene đều có hại cho sinh vật.', isTrue: false },
            { key: 'c', text: 'Đột biến thay thế một cặp nucleotide có thể không làm thay đổi amino acid.', isTrue: true },
            { key: 'd', text: 'Đột biến gene không di truyền được qua sinh sản hữu tính.', isTrue: false },
          ],
          explanations: [
            '• a) Đúng.',
            '• b) Sai: đột biến có thể có lợi, có hại hoặc trung tính.',
            '• c) Đúng: do tính thoái hóa của mã di truyền.',
            '• d) Sai: đột biến ở tế bào sinh dục có thể di truyền.',
          ],
        },
      ],
      sa: [
        {
          id: 'bio-sa-1',
          num: 'Câu 1 (Cấu trúc DNA)',
          part: 'Phần 1: Cơ chế di truyền phân tử',
          stem: 'Một đoạn phân tử DNA có 2000 nucleotide, trong đó có 400 nucleotide loại A. Số nucleotide loại G của đoạn DNA này là bao nhiêu?',
          given: 'Theo nguyên tắc bổ sung: $A + G = N / 2$.',
          steps: [
            { label: 'Bước 1', text: '$A + G = 2000 / 2 = 1000$.' },
            { label: 'Bước 2', text: '$G = 1000 - 400 = 600$.' },
          ],
          answer: '600',
          solution: 'Số nucleotide loại G là 600.',
          explanations: [],
        },
        {
          id: 'bio-sa-2',
          num: 'Câu 2 (Quần thể)',
          part: 'Phần 3: Di truyền quần thể',
          stem: 'Một quần thể cân bằng Hardy-Weinberg có tần số allele $A$ là $0,6$. Tần số kiểu gen $aa$ trong quần thể là bao nhiêu?',
          given: '$q = 1 - p = 1 - 0,6 = 0,4$.',
          steps: [
            { label: 'Bước 1', text: '$q(a) = 1 - 0,6 = 0,4$.' },
            { label: 'Bước 2', text: 'Tần số $aa = q^2 = 0,4^2 = 0,16$.' },
          ],
          answer: '0.16',
          solution: 'Tần số kiểu gen aa bằng 0,16.',
          explanations: [],
        },
      ],
    },

    lichsu: {
      mc: [
        {
          id: 'his-mc-1',
          num: 'Câu 1 (Thế giới sau 1945)',
          part: 'Phần 1: Thế giới trong và sau Chiến tranh lạnh',
          stem: 'Hội nghị Ianta (2/1945) có sự tham gia của nguyên thủ 3 cường quốc nào?',
          options: [
            { key: 'A', text: 'Liên Xô, Mĩ, Anh' },
            { key: 'B', text: 'Liên Xô, Mĩ, Pháp' },
            { key: 'C', text: 'Mĩ, Anh, Pháp' },
            { key: 'D', text: 'Liên Xô, Anh, Trung Quốc' },
          ],
          answer: 'A',
          explanation: 'Ba cường quốc tham dự Hội nghị Ianta là Liên Xô (Xtalin), Mĩ (Rudơven) và Anh (Sớcsin).',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'his-mc-2',
          num: 'Câu 2 (ASEAN)',
          part: 'Phần 2: ASEAN',
          stem: 'Hiệp hội các quốc gia Đông Nam Á (ASEAN) được thành lập năm nào?',
          options: [
            { key: 'A', text: '1957' },
            { key: 'B', text: '1967' },
            { key: 'C', text: '1976' },
            { key: 'D', text: '1995' },
          ],
          answer: 'B',
          explanation: 'ASEAN thành lập ngày 8/8/1967 tại Băng Cốc (Thái Lan) với 5 nước sáng lập.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'his-mc-3',
          num: 'Câu 3 (Cách mạng tháng Tám)',
          part: 'Phần 3: Cách mạng tháng Tám 1945',
          stem: 'Ngày 2/9/1945 tại Quảng trường Ba Đình, Chủ tịch Hồ Chí Minh đã đọc văn kiện lịch sử nào?',
          options: [
            { key: 'A', text: 'Lời kêu gọi toàn quốc kháng chiến' },
            { key: 'B', text: 'Tuyên ngôn Độc lập' },
            { key: 'C', text: 'Cương lĩnh chính trị đầu tiên' },
            { key: 'D', text: 'Chỉ thị Nhật - Pháp bắn nhau' },
          ],
          answer: 'B',
          explanation: 'Ngày 2/9/1945, Chủ tịch Hồ Chí Minh đọc bản Tuyên ngôn Độc lập, khai sinh nước Việt Nam Dân chủ Cộng hòa.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'his-mc-4',
          num: 'Câu 4 (Kháng chiến chống Pháp)',
          part: 'Phần 4: Kháng chiến chống Pháp (1945-1954)',
          stem: 'Chiến thắng nào năm 1954 đã kết thúc thắng lợi cuộc kháng chiến chống thực dân Pháp của nhân dân Việt Nam?',
          options: [
            { key: 'A', text: 'Chiến dịch Việt Bắc thu - đông' },
            { key: 'B', text: 'Chiến dịch Biên giới thu - đông' },
            { key: 'C', text: 'Chiến dịch Điện Biên Phủ' },
            { key: 'D', text: 'Chiến dịch Hồ Chí Minh' },
          ],
          answer: 'C',
          explanation: 'Chiến thắng Điện Biên Phủ (7/5/1954) đập tan hoàn toàn kế hoạch Nava, buộc Pháp ký Hiệp định Giơnevơ.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'his-mc-5',
          num: 'Câu 5 (Liên hợp quốc)',
          part: 'Phần 1: Thế giới trong và sau Chiến tranh lạnh',
          stem: 'Cơ quan nào của Liên hợp quốc giữ vai trò trọng yếu hàng đầu trong việc duy trì hòa bình và an ninh thế giới?',
          options: [
            { key: 'A', text: 'Đại hội đồng' },
            { key: 'B', text: 'Hội đồng Bảo an' },
            { key: 'C', text: 'Ban Thư kí' },
            { key: 'D', text: 'Tòa án Quốc tế' },
          ],
          answer: 'B',
          explanation: 'Hội đồng Bảo an Liên hợp quốc chịu trách nhiệm chính về duy trì hòa bình và an ninh quốc tế.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'his-mc-6',
          num: 'Câu 6 (Việt Nam gia nhập ASEAN)',
          part: 'Phần 2: ASEAN',
          stem: 'Việt Nam chính thức trở thành thành viên thứ 7 của ASEAN vào năm nào?',
          options: [
            { key: 'A', text: '1986' },
            { key: 'B', text: '1991' },
            { key: 'C', text: '1995' },
            { key: 'D', text: '1999' },
          ],
          answer: 'C',
          explanation: 'Ngày 28/7/1995, Việt Nam chính thức gia nhập ASEAN.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
      ],
      tf: [
        {
          id: 'his-tf-1',
          num: 'Câu 1 (Cách mạng tháng Tám 1945)',
          part: 'Phần 3: Cách mạng tháng Tám 1945',
          stem: 'Về Cách mạng tháng Tám năm 1945 ở Việt Nam, các nhận định sau đúng hay sai?',
          statements: [
            { key: 'a', text: 'Cách mạng tháng Tám diễn ra nhanh gọn, ít đổ máu trong vòng 15 ngày.', isTrue: true },
            { key: 'b', text: 'Hà Nội, Huế, Sài Gòn là ba địa phương giành chính quyền cuối cùng.', isTrue: false },
            { key: 'c', text: 'Thắng lợi của Cách mạng tháng Tám đã lật đổ ách thống trị của phát xít Nhật và chế độ phong kiến.', isTrue: true },
            { key: 'd', text: 'Nhật đầu hàng Đồng minh (8/1945) là điều kiện khách quan thuận lợi.', isTrue: true },
          ],
          explanations: [
            '• a) Đúng.',
            '• b) Sai: Hà Nội (19/8), Huế (23/8), Sài Gòn (25/8) giành chính quyền sớm, ảnh hưởng quyết định cả nước.',
            '• c) Đúng.',
            '• d) Đúng.',
          ],
        },
        {
          id: 'his-tf-2',
          num: 'Câu 2 (Trật tự hai cực Ianta)',
          part: 'Phần 1: Thế giới trong và sau Chiến tranh lạnh',
          stem: 'Về Trật tự thế giới hai cực Ianta (1945–1991):',
          statements: [
            { key: 'a', text: 'Hai cực đối đầu trong trật tự này là Mĩ và Liên Xô.', isTrue: true },
            { key: 'b', text: 'Chiến tranh lạnh kết thúc năm 1975.', isTrue: false },
            { key: 'c', text: 'Sự tan rã của Liên Xô năm 1991 đánh dấu sự sụp đổ của Trật tự hai cực Ianta.', isTrue: true },
            { key: 'd', text: 'Sau Chiến tranh lạnh, xu thế chung của thế giới là hòa bình, hợp tác và phát triển.', isTrue: true },
          ],
          explanations: [
            '• a) Đúng.',
            '• b) Sai: Mĩ và Liên Xô tuyên bố chấm dứt Chiến tranh lạnh năm 1989.',
            '• c) Đúng.',
            '• d) Đúng.',
          ],
        },
      ],
      sa: [
        {
          id: 'his-sa-1',
          num: 'Câu 1 (Mốc thời gian)',
          part: 'Phần 4: Kháng chiến chống Pháp',
          stem: 'Chiến dịch Điện Biên Phủ kết thúc thắng lợi vào ngày 7 tháng 5 năm nào?',
          given: 'Điền năm (4 chữ số).',
          steps: [],
          answer: '1954',
          solution: 'Ngày 7/5/1954, quân ta đánh chiếm hầm Đờ Cát, chiến dịch Điện Biên Phủ toàn thắng.',
          explanations: [],
        },
        {
          id: 'his-sa-2',
          num: 'Câu 2 (ASEAN)',
          part: 'Phần 2: ASEAN',
          stem: 'Cộng đồng ASEAN chính thức được thành lập vào cuối năm nào?',
          given: 'Điền năm (4 chữ số).',
          steps: [],
          answer: '2015',
          solution: 'Cộng đồng ASEAN chính thức thành lập ngày 31/12/2015.',
          explanations: [],
        },
      ],
    },

    dialy: {
      mc: [
        {
          id: 'geo-mc-1',
          num: 'Câu 1 (Vị trí địa lí)',
          part: 'Phần 1: Địa lí tự nhiên Việt Nam',
          stem: 'Việt Nam nằm ở rìa phía nào của bán đảo Đông Dương?',
          options: [
            { key: 'A', text: 'Rìa phía Tây' },
            { key: 'B', text: 'Rìa phía Đông' },
            { key: 'C', text: 'Rìa phía Bắc' },
            { key: 'D', text: 'Trung tâm bán đảo' },
          ],
          answer: 'B',
          explanation: 'Nước ta nằm ở rìa phía Đông của bán đảo Đông Dương, gần trung tâm khu vực Đông Nam Á.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'geo-mc-2',
          num: 'Câu 2 (Khí hậu)',
          part: 'Phần 1: Địa lí tự nhiên Việt Nam',
          stem: 'Tính chất nhiệt đới của khí hậu nước ta được quy định chủ yếu bởi yếu tố nào?',
          options: [
            { key: 'A', text: 'Vị trí nằm trong vùng nội chí tuyến' },
            { key: 'B', text: 'Địa hình đồi núi chiếm 3/4 diện tích' },
            { key: 'C', text: 'Hoạt động của gió mùa Đông Bắc' },
            { key: 'D', text: 'Tiếp giáp với Biển Đông rộng lớn' },
          ],
          answer: 'A',
          explanation: 'Nằm hoàn toàn trong vùng nội chí tuyến Bắc bán cầu nên nước ta nhận được lượng bức xạ Mặt Trời lớn quanh năm.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'geo-mc-3',
          num: 'Câu 3 (Địa hình)',
          part: 'Phần 1: Địa lí tự nhiên Việt Nam',
          stem: 'Đồng bằng châu thổ lớn nhất nước ta là đồng bằng nào?',
          options: [
            { key: 'A', text: 'Đồng bằng sông Hồng' },
            { key: 'B', text: 'Đồng bằng sông Cửu Long' },
            { key: 'C', text: 'Đồng bằng Thanh Hóa' },
            { key: 'D', text: 'Đồng bằng Nghệ An' },
          ],
          answer: 'B',
          explanation: 'Đồng bằng sông Cửu Long rộng khoảng 40.000 km², là đồng bằng lớn nhất Việt Nam.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'geo-mc-4',
          num: 'Câu 4 (Dân cư)',
          part: 'Phần 2: Địa lí dân cư',
          stem: 'Đặc điểm nổi bật của phân bố dân cư nước ta hiện nay là gì?',
          options: [
            { key: 'A', text: 'Phân bố đồng đều giữa các vùng' },
            { key: 'B', text: 'Tập trung đông ở miền núi' },
            { key: 'C', text: 'Không đều, tập trung đông ở đồng bằng và ven biển' },
            { key: 'D', text: 'Tỉ lệ dân thành thị cao hơn nông thôn' },
          ],
          answer: 'C',
          explanation: 'Dân cư nước ta phân bố chưa hợp lí: tập trung rất đông ở đồng bằng, ven biển và thưa thớt ở miền núi.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'geo-mc-5',
          num: 'Câu 5 (Thiên nhiên phân hóa)',
          part: 'Phần 1: Địa lí tự nhiên Việt Nam',
          stem: 'Ranh giới tự nhiên phân chia miền khí hậu phía Bắc và phía Nam ở nước ta là dãy núi nào?',
          options: [
            { key: 'A', text: 'Hoàng Liên Sơn' },
            { key: 'B', text: 'Trường Sơn Bắc' },
            { key: 'C', text: 'Bạch Mã' },
            { key: 'D', text: 'Hoành Sơn' },
          ],
          answer: 'C',
          explanation: 'Dãy Bạch Mã (khoảng vĩ tuyến 16°B) là ranh giới phân hóa thiên nhiên giữa phần lãnh thổ phía Bắc và phía Nam.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
        {
          id: 'geo-mc-6',
          num: 'Câu 6 (Đô thị hóa)',
          part: 'Phần 2: Địa lí dân cư',
          stem: 'Quá trình đô thị hóa ở nước ta hiện nay có đặc điểm nào sau đây?',
          options: [
            { key: 'A', text: 'Tỉ lệ dân thành thị có xu hướng tăng' },
            { key: 'B', text: 'Trình độ đô thị hóa rất cao' },
            { key: 'C', text: 'Phân bố đô thị đều khắp cả nước' },
            { key: 'D', text: 'Không gây sức ép lên hạ tầng' },
          ],
          answer: 'A',
          explanation: 'Tỉ lệ dân thành thị nước ta tăng liên tục qua các năm, nhưng nhìn chung vẫn còn thấp so với thế giới.',
          isCalc: false,
          steps: [],
          explanations: [],
        },
      ],
      tf: [
        {
          id: 'geo-tf-1',
          num: 'Câu 1 (Biển Đông)',
          part: 'Phần 1: Địa lí tự nhiên Việt Nam',
          stem: 'Về ảnh hưởng của Biển Đông đối với thiên nhiên Việt Nam, các phát biểu sau đúng hay sai?',
          statements: [
            { key: 'a', text: 'Biển Đông làm tăng độ ẩm của các khối khí qua biển, mang lại lượng mưa lớn.', isTrue: true },
            { key: 'b', text: 'Biển Đông làm khí hậu nước ta mang tính lục địa khắc nghiệt.', isTrue: false },
            { key: 'c', text: 'Vùng biển nước ta có nguồn tài nguyên sinh vật và khoáng sản phong phú.', isTrue: true },
            { key: 'd', text: 'Bão từ Biển Đông thường gây thiên tai cho vùng ven biển nước ta.', isTrue: true },
          ],
          explanations: [
            '• a) Đúng.',
            '• b) Sai: Biển Đông giúp khí hậu nước ta điều hòa hơn, mang tính hải dương.',
            '• c) Đúng.',
            '• d) Đúng.',
          ],
        },
        {
          id: 'geo-tf-2',
          num: 'Câu 2 (Lao động & Dân số)',
          part: 'Phần 2: Địa lí dân cư',
          stem: 'Về dân số và lao động Việt Nam hiện nay:',
          statements: [
            { key: 'a', text: 'Nước ta có quy mô dân số đông, nguồn lao động dồi dào.', isTrue: true },
            { key: 'b', text: 'Tốc độ gia tăng dân số tự nhiên hiện nay đang tăng vọt.', isTrue: false },
            { key: 'c', text: 'Chất lượng nguồn lao động ngày càng được nâng lên nhờ đào tạo.', isTrue: true },
            { key: 'd', text: 'Phần lớn dân số nước ta vẫn sinh sống ở khu vực nông thôn.', isTrue: true },
          ],
          explanations: [
            '• a) Đúng.',
            '• b) Sai: tỉ lệ gia tăng tự nhiên có xu hướng giảm.',
            '• c) Đúng.',
            '• d) Đúng (dù tỉ lệ thành thị đang tăng).',
          ],
        },
      ],
      sa: [
        {
          id: 'geo-sa-1',
          num: 'Câu 1 (Mật độ dân số)',
          part: 'Phần 2: Địa lí dân cư',
          stem: 'Một tỉnh có diện tích $4.000\\text{ km}^2$ và dân số là $1.200.000$ người. Mật độ dân số của tỉnh đó là bao nhiêu người/$\\text{km}^2$?',
          given: 'Mật độ dân số = Dân số / Diện tích.',
          steps: [
            { label: 'Bước 1', text: '$1.200.000 / 4.000 = 300$ người/$\\text{km}^2$.' },
          ],
          answer: '300',
          solution: 'Mật độ dân số là 300 người/km².',
          explanations: [],
        },
        {
          id: 'geo-sa-2',
          num: 'Câu 2 (Biên độ nhiệt)',
          part: 'Phần 1: Địa lí tự nhiên Việt Nam',
          stem: 'Một trạm khí tượng có nhiệt độ trung bình tháng nóng nhất là $29,4^\\circ\\text{C}$ và tháng lạnh nhất là $16,4^\\circ\\text{C}$. Biên độ nhiệt năm của trạm đó là bao nhiêu $^\\circ\\text{C}$?',
          given: 'Biên độ nhiệt = $T_{\\max} - T_{\\min}$.',
          steps: [
            { label: 'Bước 1', text: '$29,4 - 16,4 = 13^\\circ\\text{C}$.' },
          ],
          answer: '13',
          solution: 'Biên độ nhiệt năm là 13 °C.',
          explanations: [],
        },
      ],
    },
  };

  window.SUBJECT_META = SUBJECT_META;
  window.SUBJECT_DATA = {
    toan: window.TOAN_DATA || { mc: [], tf: [], sa: [] },
    tienganh: window.TIENGANH_DATA || { mc: [], tf: [], sa: [] },
    ...EXTRA_SUBJECTS,
    ...(window.LICHSU_DATA ? { lichsu: window.LICHSU_DATA } : {}),
    ...(window.SINHHOC_DATA ? { sinhhoc: window.SINHHOC_DATA } : {}),
    ...(window.DIALY_DATA ? { dialy: window.DIALY_DATA } : {}),
    ...(window.HOAHOC_DATA ? { hoahoc: window.HOAHOC_DATA } : {}),
  };

  window.QUIZ_DIAGRAMS = Object.assign(
    window.QUIZ_DIAGRAMS || {},
    window.TOAN_DIAGRAMS || {},
    window.TIENGANH_DIAGRAMS || {},
    window.LICHSU_DIAGRAMS || {}
  );

  function resolveInitialSubject() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('subject');
      if (fromUrl && SUBJECT_META[fromUrl]) {
        localStorage.setItem(SUBJECT_KEY, fromUrl);
        return fromUrl;
      }
      const fromStorage = localStorage.getItem(SUBJECT_KEY);
      if (fromStorage && SUBJECT_META[fromStorage]) {
        return fromStorage;
      }
      if (fromStorage && !SUBJECT_META[fromStorage]) {
        localStorage.setItem(SUBJECT_KEY, 'tienganh');
      }
    } catch {}
    return 'tienganh';
  }

  const activeSubject = resolveInitialSubject();
  window.ACTIVE_SUBJECT = activeSubject;
  window.QUIZ_DATA = window.SUBJECT_DATA[activeSubject] || window.SUBJECT_DATA.tienganh;
  window.setActiveSubject = (subjectId) => {
    if (!SUBJECT_META[subjectId]) return;
    try {
      localStorage.setItem(SUBJECT_KEY, subjectId);
    } catch {}
  };
})();
