// 用途地域あての問題を作る（ブラウザと node の両方で使う）。
// 中身は、e-Gov 法令検索の都市計画法 第9条（各用途地域の目的）と、建築基準法 別表第二（用途地域ごとに建てられる・建てられない建築物）に書いてあることだけ（2026-11-17 に読んだ。下の SRC）。
// 1問は、地域の目的や、建てられる・建てられないものの説明を見て、用途地域（13）を選ぶ。正解したら2段目「この地域は、どの系統？」（名前に「住居」「商業」「工業」のどれが入るか）を選ぶ。
// 政令で決める細かい数字・例外、自治体ごとの指定（どこが何地域か）、ひとつひとつの建物を建てられるかの判断は扱わない。
// 第一種と第二種のように、条文の「主として」の有無だけで分かれる組は、その言葉だけでは見分けにくいので、same に入れて、まちがいの選び肢に出さない。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS は最後に足すだけにし、足す種類には since:"YYYY-MM-DD"（出し始める日・公開の翌日以降）を付ける。
// 日の抽選はその日にあった種類だけから選ぶので、過去の日と今日の5問は変わらない。言い回し（選び肢・問いの文）は足さない（保存ずみの tag から別の文ができるため）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const TOSHI = "https://laws.e-gov.go.jp/law/343AC0000000100";
  const KENCHIKU = "https://laws.e-gov.go.jp/law/325AC0000000201";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    toshi: ["e-Gov 法令検索「都市計画法」第9条", TOSHI],
    kenchiku: ["e-Gov 法令検索「建築基準法」別表第二", KENCHIKU],
  };

  // 選び肢になる用途地域（13。都市計画法 第9条1〜13項の順）
  const LEVELS = ["第一種低層住居専用地域", "第二種低層住居専用地域", "第一種中高層住居専用地域", "第二種中高層住居専用地域", "第一種住居地域", "第二種住居地域", "準住居地域", "田園住居地域",
    "近隣商業地域", "商業地域", "準工業地域", "工業地域", "工業専用地域"];
  // 用途地域 → 系統（名前に入っている言葉で分ける）
  const grpOf = (z) => (z.includes("住居") ? "jukyo" : z.includes("商業") ? "shogyo" : "kogyo");
  const GRP_OF = Object.fromEntries(LEVELS.map((z) => [z, grpOf(z)]));
  // 2段目「この地域は、どの系統？」の3つ
  const GROUPS = {
    jukyo: { name: "住居系", sub: "名前に「住居」が入る8つ" },
    shogyo: { name: "商業系", sub: "名前に「商業」が入る2つ" },
    kogyo: { name: "工業系", sub: "名前に「工業」が入る3つ" },
  };
  const GRP_WHY = {
    jukyo: "名前に「住居」が入る8つの地域（都市計画法 第9条1〜8項）は、どれも住まいの環境を守ることが目的に入っています。",
    shogyo: "名前に「商業」が入る2つの地域（都市計画法 第9条9・10項）は、商業その他の業務の便利さを増すための地域です。",
    kogyo: "名前に「工業」が入る3つの地域（都市計画法 第9条11〜13項）は、工業の便利さを増すための地域です。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end

  // 選び肢：やさしいは3つ（まぎらわしい地域 near を入れない）、ふつうは4つ、むずかしいは4つ（near を1つ必ず入れる）
  function distract(R, a, lv, near, same) {
    const all = LEVELS.map((_, i) => i).filter((i) => i !== a && !same.includes(i)); // same：この説明にも当てはまりうる地域。まちがいの選び肢にしない
    if (lv === 0) return pickN(R, all.filter((i) => !near.includes(i)), 2);
    if (lv === 1) return pickN(R, all, 3);
    const nb = all.filter((i) => near.includes(i)), rest = all.filter((i) => !near.includes(i));
    return [...pickN(R, nb, 1), ...pickN(R, rest, 2)];
  }
  function zoneQ(a, sit, near, same) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = distract(R, a, lv, near, same);
      const q = sit[si] + "　この用途地域は？";
      return { type: "act", media: sit.media, q, opts: shuffle(R, [a, ...ds]).map((i) => LEVELS[i]), ans: LEVELS[a], rev: false, v: `${si}:${ds.join(".")}` };
    };
  }
  // id：種類、lv：難しさ、ans：答えの地域、look：1回目のヒント、key：2回目のヒント（条文の言葉）、why：説明、sit：言い方、near：まぎらわしい地域、src：出典、same：これにも当てはまりうる地域
  const K = (id, lv, ans, look, key, why, sit, near = [], src = ["toshi"], same = []) => {
    const a = LEVELS.indexOf(ans), nr = near.map((n) => LEVELS.indexOf(n)), sm = same.map((n) => LEVELS.indexOf(n));
    if (a < 0 || nr.some((i) => i < 0) || sm.some((i) => i < 0)) throw new Error("用途地域の名前がちがう: " + id);
    sit.media = src[0] === "toshi" ? "地域の目的" : "建てられるもの";
    return { id, lv, a, ans, grp: GRP_OF[ans], near: nr, same: sm, name: ans, look, key, why, src, make: zoneQ(a, sit, nr, sm) };
  };

  const KINDS = [
    // ---- やさしい（都市計画法 第9条の目的） ----
    K("ichitei", 0, "第一種低層住居専用地域", "家の高さに注目しましょう。", "低層住宅に係る良好な住居の環境を保護するため定める地域。",
      "第一種低層住居専用地域は、低層住宅（低い家）のよい住まいの環境を守るための地域です（都市計画法 第9条1項）。",
      ["低い家（低層住宅）の、よい住まいの環境を守るための地域。", "一戸建てなど低い家が並ぶ、静かな住まいの環境を守る地域。"], ["第一種中高層住居専用地域"], ["toshi"], ["第二種低層住居専用地域", "田園住居地域"]),
    K("chuko", 0, "第一種中高層住居専用地域", "家の高さに注目しましょう。", "中高層住宅に係る良好な住居の環境を保護するため定める地域。",
      "第一種中高層住居専用地域は、中高層住宅（マンションなど）のよい住まいの環境を守るための地域です（都市計画法 第9条3項）。",
      ["マンションなど中高層の住宅の、よい住まいの環境を守るための地域。", "中高層の住宅が建ち並ぶ、住まいの環境を守る地域。"], ["第一種低層住居専用地域"], ["toshi"], ["第二種中高層住居専用地域"]),
    K("kinsho", 0, "近隣商業地域", "だれのための店かに注目しましょう。", "近隣の住宅地の住民に対する日用品の供給を行うことを主たる内容とする商業その他の業務の利便を増進するため定める地域。",
      "近隣商業地域は、近くの住宅地に住む人へ日用品を売ることを主にした、商業などの便利さを増すための地域です（都市計画法 第9条9項）。",
      ["近くの住宅地に住む人へ、日用品を売る店などの便利さを増すための地域。", "まわりの住宅地の人が毎日の買い物をする商店街のような、商業の便利さを増す地域。"], ["商業地域"], ["toshi"]),
    K("shogyo", 0, "商業地域", "何の便利さを増すかに注目しましょう。", "主として商業その他の業務の利便を増進するため定める地域。",
      "商業地域は、おもに商業その他の業務の便利さを増すための地域です（都市計画法 第9条10項）。",
      ["おもに、商業その他の業務の便利さを増すための地域。", "店や会社が集まる、商業などの便利さをおもに増すための地域。"], ["準工業地域"], ["toshi"], ["近隣商業地域"]),
    K("kosen", 0, "工業専用地域", "住宅に注目しましょう。", "工業専用地域内に建築してはならない建築物：住宅、共同住宅、寄宿舎又は下宿。",
      "工業専用地域は、13の用途地域の中でただ1つ、住宅を建ててはいけない地域です（建築基準法 別表第二（わ）項）。工業の便利さを増すための地域です（都市計画法 第9条13項）。",
      ["13の用途地域の中で、ただ1つ、住宅を建ててはいけない地域。", "家もアパートも建てられない、工場のための地域。"], ["工業地域"], ["kenchiku", "toshi"]),
    K("denen", 0, "田園住居地域", "何といっしょに住まいを守るかに注目しましょう。", "農業の利便の増進を図りつつ、これと調和した低層住宅に係る良好な住居の環境を保護するため定める地域。",
      "田園住居地域は、農業の便利さを増しながら、それと調和した低い家のよい住まいの環境を守るための地域です（都市計画法 第9条8項）。",
      ["農業の便利さを増しながら、それと調和した低い家の住まいの環境を守る地域。", "畑と低い家がまじる町で、農業と住まいの両方を大事にする地域。"], ["第一種低層住居専用地域"]),
    // ---- ふつう ----
    K("junju", 1, "準住居地域", "道路に注目しましょう。", "道路の沿道としての地域の特性にふさわしい業務の利便の増進を図りつつ、これと調和した住居の環境を保護するため定める地域。",
      "準住居地域は、道路の沿道にふさわしい業務の便利さを増しながら、それと調和した住まいの環境を守るための地域です（都市計画法 第9条7項）。",
      ["道路の沿道にふさわしい業務の便利さを増しながら、それと調和した住まいの環境を守る地域。", "大きな道路ぞいで、車の関係の仕事と住まいを両立させる地域。"], ["第二種住居地域"]),
    K("junko", 1, "準工業地域", "どんな工業かに注目しましょう。", "主として環境の悪化をもたらすおそれのない工業の利便を増進するため定める地域。",
      "準工業地域は、おもに環境を悪くするおそれのない工業の便利さを増すための地域です（都市計画法 第9条11項）。",
      ["おもに、環境を悪くするおそれのない工業の便利さを増すための地域。", "町工場と住宅や店がまじる、環境を悪くしない工業のための地域。"], ["工業地域"]),
    K("kogyo", 1, "工業地域", "「おもに」が付くかに注目しましょう。", "主として工業の利便を増進するため定める地域。",
      "工業地域は、おもに工業の便利さを増すための地域です（都市計画法 第9条12項）。「おもに」が付かない工業専用地域とちがい、住宅も建てられます。",
      ["おもに、工業の便利さを増すための地域。", "工場が多いが住宅も建てられる、おもに工業のための地域。"], ["準工業地域"], ["toshi"], ["工業専用地域"]),
    K("ichiju", 1, "第一種住居地域", "家の高さの言葉があるかに注目しましょう。", "住居の環境を保護するため定める地域。",
      "第一種住居地域は、住居の環境を守るための地域です（都市計画法 第9条5項）。「低層」「中高層」と家の高さを決めていません。",
      ["家の高さを決めずに、住居の環境を守るための地域。", "低層・中高層と分けずに、住まいの環境を守る地域（「おもに」は付かない）。"], ["第一種中高層住居専用地域"], ["toshi"], ["第二種住居地域", "準住居地域"]),
    K("denen2", 1, "田園住居地域", "農業のための建物に注目しましょう。", "田園住居地域内に建築することができる建築物：農産物の生産、集荷、処理又は貯蔵に供するもの…",
      "低層住宅のための地域の中で、農産物をつくる・集める・しまう建物や、農業の資材の倉庫を建てられるのは、田園住居地域です（建築基準法 別表第二（ち）項）。",
      ["低層住宅のための地域のうち、農産物を集めたりしまったりする建物を建てられる地域。", "農産物をつくる・集める・しまう建物や、農業の資材をしまう倉庫を建てられる、低い家の地域。"], ["第二種低層住居専用地域"], ["kenchiku", "toshi"]),
    // ---- むずかしい（建築基準法 別表第二） ----
    K("nitei", 2, "第二種低層住居専用地域", "第一種低層住居専用地域とくらべましょう。", "店舗、飲食店その他…床面積の合計が百五十平方メートル以内のもの（三階以上の部分をその用途に供するものを除く。）",
      "第二種低層住居専用地域では、店や飲食店を床面積150㎡まで（2階まで）建てられます（建築基準法 別表第二（ろ）項）。第一種低層住居専用地域では、店だけの建物は建てられません。",
      ["おもに低い家の住まいを守る地域だが、小さな店や飲食店（床面積150㎡まで・2階まで）も建てられる。", "第一種低層住居専用地域では建てられない、店だけの小さな建物（150㎡まで）を建てられる、低い家の地域。"], ["第一種低層住居専用地域"], ["kenchiku", "toshi"], ["田園住居地域"]),
    K("nichu", 2, "第二種中高層住居専用地域", "事務所と、ホテルに注目しましょう。", "第二種中高層住居専用地域内に建築してはならない建築物：ホテル又は旅館／…床面積の合計が千五百平方メートルを超えるもの。",
      "第二種中高層住居専用地域では、事務所なども2階以下・1,500㎡までなら建てられますが、ホテル・旅館は建てられません（建築基準法 別表第二（に）項）。",
      ["病院や大学に加えて、事務所なども2階以下・1,500㎡までなら建てられる。ただし、ホテルや旅館は建てられない。", "第一種中高層住居専用地域より店や事務所が建てやすい（1,500㎡まで）が、ホテル・旅館はだめな地域。"], ["第一種中高層住居専用地域", "第一種住居地域"], ["kenchiku"]),
    K("ichiju2", 2, "第一種住居地域", "ホテルとカラオケボックスに注目しましょう。", "建築してはならない：マージャン屋、ぱちんこ屋…／カラオケボックス…／…三千平方メートルを超えるもの。",
      "第一種住居地域では、ホテルや店・事務所を床面積3,000㎡まで建てられますが、カラオケボックスやぱちんこ屋は建てられません（建築基準法 別表第二（ほ）項）。",
      ["ホテルや事務所は床面積3,000㎡まで建てられるが、カラオケボックスやぱちんこ屋は建てられない地域。", "住居系で、ホテルは建てられるのに、マージャン屋・ぱちんこ屋・カラオケボックスはだめな地域。"], ["第二種住居地域", "第二種中高層住居専用地域"], ["kenchiku"]),
    K("niju", 2, "第二種住居地域", "カラオケボックスと劇場に注目しましょう。", "建築してはならない：劇場、映画館、演芸場若しくは観覧場…／原動機を使用する工場で作業場の床面積が五十平方メートル超…",
      "第二種住居地域では、カラオケボックスやぱちんこ屋は建てられますが、劇場・映画館や、作業場が50㎡をこえる原動機を使う工場は建てられません（建築基準法 別表第二（へ）項）。",
      ["カラオケボックスやぱちんこ屋は建てられるが、劇場・映画館は（小さくても）建てられない住居系の地域。", "住居系で、カラオケボックスはよいが、映画館や、作業場が50㎡をこえる機械の工場はだめな地域。"], ["第一種住居地域", "準住居地域"], ["kenchiku"]),
    K("kinsho2", 2, "近隣商業地域", "キャバレーに注目しましょう。", "近隣商業地域内に建築してはならない建築物：キャバレー、料理店その他これらに類するもの。",
      "近隣商業地域では、映画館や大きな店は建てられますが、キャバレーや料理店は建てられません。商業地域では建てられます（建築基準法 別表第二（り）項・（ぬ）項）。",
      ["映画館や大きな店は建てられるが、キャバレーや料理店は建てられない商業系の地域。", "商業系の2つのうち、キャバレーを建ててはいけないほう。"], ["商業地域"], ["kenchiku"]),
    K("kogyo2", 2, "工業地域", "住宅と学校に注目しましょう。", "工業地域内に建築してはならない建築物：ホテル又は旅館／学校（幼保連携型認定こども園を除く。）／病院。",
      "工業地域では住宅は建てられますが、学校（幼保連携型認定こども園を除く）・病院・ホテルは建てられません（建築基準法 別表第二（を）項）。工業専用地域は住宅もだめ、準工業地域は学校・病院もよい地域です。",
      ["住宅は建てられるが、学校（幼保連携型認定こども園を除く）・病院・ホテルは建てられない地域。", "家は建ててよいのに、小学校や病院は建ててはいけない地域。"], ["工業専用地域", "準工業地域"], ["kenchiku"]),
    K("junko2", 2, "準工業地域", "工業系の3つをくらべましょう。", "準工業地域内に建築してはならない建築物：火薬類（玩具煙火を除く。）の製造／…危険物の貯蔵又は処理…",
      "準工業地域では、火薬類（玩具煙火のぞく）の製造などの工場はだめでも、住宅・店・学校・病院は建てられます（建築基準法 別表第二（る）項）。工業地域では学校・病院も、工業専用地域では住宅もだめです。",
      ["工業系の地域で、住宅も学校も病院も建てられるが、火薬類（おもちゃ花火のぞく）の工場はだめな地域。", "工業系の3つのうち、学校や病院まで建てられる地域。"], ["工業地域"], ["kenchiku"]),
  ];
  KINDS.find((k) => k.id === "kosen").name = "工業専用地域";
  KINDS.find((k) => k.id === "denen2").name = "田園住居地域（農産物の店）"; // 用途地域帳で「田園住居地域」と見分ける
  KINDS.find((k) => k.id === "ichiju2").name = "第一種住居地域（ホテル・カラオケ）";
  KINDS.find((k) => k.id === "kinsho2").name = "近隣商業地域（キャバレー）";
  KINDS.find((k) => k.id === "kogyo2").name = "工業地域（学校・病院）";
  KINDS.find((k) => k.id === "junko2").name = "準工業地域（工業系の3つ）";
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv, date) => KINDS.filter((k) => k.lv === lv && (!date || !k.since || k.since <= date)).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "ichitei|2026-11-18:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], src: k.src.map((s) => SRC[s]), ...p };
  }
  // 同じ問題かを見分ける鍵（種類・言い方・選び肢の組）
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // 今日の5問（やさしい2・ふつう2・むずかしい1）。種類は重ねない
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0, date), 2), n = pickN(R, kindsOf(1, date), 2), h = pickN(R, kindsOf(2, date), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級の3問（むずかしいだけ・今日の5問のむずかしいとは別の種類）
  function hardOld(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2, date).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  // HARD_FROM の日から、前の日の上級に出た種類を使わない（前の2日にも出ていない種類を先に取る）。過去の日は変えない
  // （2026-12 game-fun：上級の 48% が前の日の上級と同じ種類。baibai-kimari#27 と同じ形）
  const HARD_FROM = "2026-12-24", hardMemo = new Map();
  const dayShift = (date, n) => new Date(Date.parse(date + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  function hardNew(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), all = kindsOf(2, date).filter((x) => x !== dh);
    const kinds = (d) => hardTags(d).map((t) => t.split("|")[0]), p1 = new Set(kinds(dayShift(date, -1))), p2 = new Set(kinds(dayShift(date, -2)));
    const fresh = all.filter((x) => !p1.has(x) && !p2.has(x)), mid = all.filter((x) => !p1.has(x) && p2.has(x));
    const h = [...pickN(R, fresh, fresh.length), ...pickN(R, mid, mid.length), ...pickN(R, all.filter((x) => p1.has(x)), all.length)].slice(0, 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  function hardTags(date) {
    if (date < HARD_FROM) return hardOld(date);
    if (!hardMemo.has(date)) for (let d = HARD_FROM; d <= date; d = dayShift(d, 1)) if (!hardMemo.has(d)) hardMemo.set(d, hardNew(d));
    return hardMemo.get(date).slice();
  }

  const YTO = { KINDS, BY, GROUPS, GRP_OF, GRP_WHY, LV, SRC, LEVELS, ORGS: LEVELS, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, HARD_FROM, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = YTO; else root.YTO = YTO;
})(typeof self !== "undefined" ? self : this);
