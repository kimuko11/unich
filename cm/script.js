// 🎛️外部HTMLのヘッダ部品とSVGフィルタの読み込み (最初にDOMを完成させる)

async function 外部HTML読み込み() {
    try {
        const [設定, 開発, SVG] = await Promise.all([
            fetch('https://kimuko11.github.io/unich/cm/i_set.html'),
            fetch('https://kimuko11.github.io/unich/cm/i_dev.html'),
            fetch('https://kimuko11.github.io/unich/cm/i_svg.html')
        ]);

        if (!設定.ok || !開発.ok || !SVG.ok) { throw new Error('設定の一部が読み込み失敗'); }

        const 設定html = await 設定.text();
        const 開発html = await 開発.text();
        const SVG_html = await SVG.text();

        const 設定コンテナ = document.getElementById('設定コンテナ');
        const 開発コンテナ = document.getElementById('開発コンテナ');
        const SVGフィルタ  = document.getElementById('SVGフィルタ');

        if (設定コンテナ) 設定コンテナ.outerHTML = 設定html;
        if (開発コンテナ) 開発コンテナ.outerHTML = 開発html;
        if (SVGフィルタ)  SVGフィルタ.outerHTML  = SVG_html;

    } catch (error) {
        console.error(error);
    }
}


// 🎛️DOM完成後の初期化や判定

document.addEventListener('DOMContentLoaded', async () => {
    await 外部HTML読み込み();

    効果音キャッシュ化();
    音声状態の判定();
    設定の初期化();
    操作環境の判定();
    表示範囲の初期化();
});


// 🎛️効果音

// ▫️事前デコードとキャッシュ化

const 効果音キャッシュ = {};

function 効果音キャッシュ化() {
    const 全効果音 = document.querySelectorAll('[data-効音]'); // DOM上の data-効音 を全て読み込む

    const 効果音一覧 = new Set(); // 重複読み込みを防ぐため
    全効果音.forEach(要素 => {
        if (要素.dataset["効音"]) {
            効果音一覧.add(要素.dataset["効音"]);
        }
    });

    効果音一覧.add('https://kimuko11.github.io/unich/se/ryusei_s.mp3'); // 見出しのSE
    効果音一覧.add('https://kimuko11.github.io/unich/se/button_m.mp3'); // 音声ONのSE
    効果音一覧.add('https://kimuko11.github.io/unich/se/slide_h.mp3');  // スライド登場のSE
    効果音一覧.add('https://kimuko11.github.io/unich/se/slide_m.mp3');
    効果音一覧.add('https://kimuko11.github.io/unich/se/slide_l.mp3');

    効果音一覧.forEach(パス => {
        if (typeof 効果音読み込み === 'function') {
            効果音読み込み(パス);
        }
    });
};

async function 効果音読み込み(パス) {
    try {
        const 応答     = await fetch(パス);
        const 生データ = await 応答.arrayBuffer();
        効果音キャッシュ[パス] = await 音声コンテキスト.decodeAudioData(生データ);
    } catch (エラー) {
        console.warn(`効果音読み込み失敗: ${パス}`, エラー);
    }
}

// ▫️効果音再生

function 効果音再生(パス, 音量倍率 = 1) {
    if (!音声再生可能() || !パス || 効果音量 <= 0) return;

    const バッファ = 効果音キャッシュ[パス];
    if (!バッファ || !(バッファ instanceof AudioBuffer)) {
        setTimeout(() => 効果音再生(パス, 音量倍率), 100); // 読み込み待ちのリトライ
        return;
    }

    const 再生ノード = 音声コンテキスト.createBufferSource();
    const 音量ノード = 音声コンテキスト.createGain();

    再生ノード.buffer = バッファ;

    const 最終音量 = 効果音量 * 音量倍率;
    const 適用音量 = Math.min(Math.max(最終音量, 0), 1);
    音量ノード.gain.setValueAtTime(適用音量, 音声コンテキスト.currentTime);

    再生ノード.connect(音量ノード).connect(音声コンテキスト.destination);
    再生ノード.start(0);
}


// 🎛️ボイス

// ▫️事前デコードとキャッシュ化

const ボイス一覧 = {
    ドク: 'https://kimuko11.github.io/unich/se/doc.mp3',
    ユニ: 'https://kimuko11.github.io/unich/se/uni.mp3',
    第三: 'https://kimuko11.github.io/unich/se/oth.mp3'
};

const ボイスキャッシュ = {};

Object.entries(ボイス一覧).forEach(([キャラ, パス]) => {
    ボイス読み込み(キャラ, パス);
});

async function ボイス読み込み(キャラ, パス) {
    try {
        const 応答     = await fetch(パス);
        const 生データ = await 応答.arrayBuffer();
        ボイスキャッシュ[キャラ] = await 音声コンテキスト.decodeAudioData(生データ);
    } catch (エラー) {
        console.warn(`ボイス読み込み失敗: ${キャラ}`, エラー);
    }
}

// ▫️ボイス再生

function ボイス再生(キャラ, 変動率 = 0.02, 音量倍率 = 1) {
    if (!音声再生可能() || ボイス音量 <= 0) return; // 音声再生不可、もしくは音量0なら再生スキップ

    const バッファ = ボイスキャッシュ[キャラ];
    if (!バッファ) return; // デコード未完了ならスキップ

    const 再生ノード = 音声コンテキスト.createBufferSource();
    const 音量ノード = 音声コンテキスト.createGain();

    再生ノード.buffer = バッファ;

    const ピッチ揺らぎ = (1 - 変動率) + Math.random() * (変動率 * 2);   // 感情に応じたピッチ揺らぎ
    再生ノード.playbackRate.value = ピッチ揺らぎ;

    const 音量揺らぎ   = (0.9 + 変動率) + Math.random() * (変動率 * 2); // 感情に応じた音量微増と揺らぎ
    const 最終音量 = ボイス音量 * 音量揺らぎ * 音量倍率;
    const 適用音量 = Math.min(Math.max(最終音量, 0), 1);  // 0.0～1.0 の範囲に収める
    音量ノード.gain.setValueAtTime(適用音量, 音声コンテキスト.currentTime);

    再生ノード.connect(音量ノード).connect(音声コンテキスト.destination);
    再生ノード.start(0);
}


// 🎛️ Web Audio API 初期化 と ユーザー操作による起動

const 音声コンテキスト = new (window.AudioContext || window.webkitAudioContext)();

let 初回タップ済み = false;

function 音声状態の判定(初回タップ = false) {
    const 入力_ボイス音量 = document.getElementById('ボイス音量');
    const 入力_効果音量   = document.getElementById('効果音量');
    const 音量項目一覧    = [入力_ボイス音量, 入力_効果音量].filter(Boolean);

    if (音声コンテキスト.state === 'running') {
        初回タップ済み = true;
        
        document.querySelectorAll('.未タップ').forEach(要素 => 要素.style.display = 'none');
        document.querySelectorAll('.タップ済').forEach(要素 => 要素.style.display = 'block'); // 表示切替
        
        音量項目一覧.forEach(入力 => {
            const 親項目 = 入力.closest('.設定項目');
            if (親項目) 親項目.classList.remove('無効');
        });

        if (初回タップ) {
            if (typeof 効果音再生 === 'function') 効果音再生('https://kimuko11.github.io/unich/se/button_m.mp3');

            const 音声状態 = document.querySelector('#音声状態'); // 🔊ON 表示
            if (音声状態) {
                音声状態.classList.remove('出現→消滅');
                void 音声状態.offsetWidth; 
                音声状態.style.setProperty('--待機', '0s');
                音声状態.classList.add('出現→消滅');
            }
        }

        document.removeEventListener('click',   音声解除);
        document.removeEventListener('keydown', 音声解除);
    } else {
        音量項目一覧.forEach(入力 => { // 未タップ
            const 親項目 = 入力.closest('.設定項目');
            if (親項目) 親項目.classList.add('無効');
        });
    }
}

function 音声解除() {
    音声コンテキスト.resume().then(() => {
        音声状態の判定(true);
    }).catch(() => {}); // 失敗したら次の操作で再挑戦
}

document.addEventListener('click',   音声解除);
document.addEventListener('keydown', 音声解除);

function 音声再生可能() { // 再生してよい状態かの一括判定
    return 初回タップ済み && 音声コンテキスト.state === 'running';
}


// 🎛️スクロールによる画面内出現の監視 (▼クラス)

const ページ開始時刻 = performance.now(); // キャラの画面内登場の監視と共用
const body要素       = document.body;

const 開発用フラグ   = localStorage.getItem('preview_from') !== null || localStorage.getItem('preview_to') !== null;
const 出現指定時間   = body要素 ? parseInt(body要素.dataset["出現"], 10) : NaN;
const 指定出現時間   = !isNaN(出現指定時間) ? 出現指定時間 : 0; // 指定時間がない場合は即出現
const 出現基準時間   = 開発用フラグ ? 0 : 指定出現時間;         // 開発モード中も即出現

const 出現閾値既定値 = 1;         // data-閾値 (threshold) 既定値
const 出現マップ     = new Map(); // 監視対象要素 → .再生 を付与する要素の配列
const 出現監視一覧   = new Map(); // threshold値 → IntersectionObserver（同じ閾値は1つに共有）

function 出現実行(要素) {
    要素.classList.add('再生');

    if (!初回タップ済み || !スイッチ登場アニメ) return; // 未タップか登場アニメOFFなら登場効果音はスキップ

    const 対象要素 = 要素.matches('[data-効音]') ? 要素 : 要素.querySelector('[data-効音]'); // 効果音が指定されているなら再生
    if (対象要素 && 対象要素.dataset["効音"]) {
        const パス     = 対象要素.dataset["効音"];
        const 音量倍率 = parseFloat(対象要素.dataset["音量"] || '1'); // data-音量 未設定時は 1
        const 待機秒   = parseFloat(対象要素.dataset["待機"] || '0'); // data-待機 未設定時は 0

        if (待機秒 > 0) {
            const アニメ速度倍率 = アニメ速度取得();
            const 遅延ms = (待機秒 * 1000) / アニメ速度倍率; // アニメ速度に追従して変動
            setTimeout(() => {
                if (typeof 効果音再生 === 'function') 効果音再生(パス, 音量倍率);
            }, 遅延ms);
        } else {
            if (typeof 効果音再生 === 'function') 効果音再生(パス, 音量倍率);
        }
    }
}

function アニメ速度取得() {
    const 計算値 = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--動速'));
    return (isNaN(計算値) || 計算値 <= 0) ? 1 : 計算値;
}
 
function 出現交差時(項目一覧, 監視) {
    項目一覧.forEach((項目) => {
        if (!項目.isIntersecting) return;
        監視.unobserve(項目.target); // 一度再生したら監視終了

        const 対象一覧 = 出現マップ.get(項目.target) || [項目.target];
        const 経過時刻 = performance.now() - ページ開始時刻;
        const 現在倍率 = アニメ速度取得();
        const 再生時刻 = 出現基準時間 / 現在倍率;
        const 残り時刻 = 再生時刻 - 経過時刻;
        const 再生実行 = () => 対象一覧.forEach(出現実行);

        if (残り時刻 > 0) {
            setTimeout(再生実行, 残り時刻);
        } else {
            再生実行();
        }
    });
}

function 出現監視取得(閾値) {
    if (!出現監視一覧.has(閾値)) {
        const 監視 = new IntersectionObserver(
            (項目一覧) => 出現交差時(項目一覧, 監視),
            { threshold: 閾値 }
        );
        出現監視一覧.set(閾値, 監視);
    }
    return 出現監視一覧.get(閾値);
}

document.querySelectorAll('.▼').forEach((要素) => {
    const 親要素監視系 = 要素.classList.contains('横滑') || 要素.classList.contains('見出枠') || 要素.classList.contains('拡大') || 要素.classList.contains('半転'); // 初期配置が本配置と異なり、threshold 計算不能な要素
    const 監視対象    = 親要素監視系 ? 要素.parentElement : 要素;
    const 指定閾値    = parseFloat(要素.dataset["閾値"]);
    const 閾値        = Number.isNaN(指定閾値) ? 出現閾値既定値 : 指定閾値;
    const 監視        = 出現監視取得(閾値);

    if (!出現マップ.has(監視対象)) {
        出現マップ.set(監視対象, []);
        監視.observe(監視対象);
    }
    出現マップ.get(監視対象).push(要素);
});


// 🎛️スクロールによる画面外退去の監視 (追従消滅クラス)

const 画面外消去監視 = new IntersectionObserver((項目一覧, 監視) => {
    項目一覧.forEach((項目) => {
        if (!項目.isIntersecting && 項目.boundingClientRect.top < 0) { // 画面外、かつY座標が画面上部より上
            監視.unobserve(項目.target); // 監視解除
            項目.target.remove();        // DOMとメモリから完全消去
        }
    });
}, {
    threshold: 0 // 画面上部に消えた瞬間
});

document.querySelectorAll('.追従消滅').forEach((要素) => {
    画面外消去監視.observe(要素);
});


// 🎛️ローディングマスク

const 標準画像読み込み = [
    'https://kimuko11.github.io/unich/im/bg_enkei.webp',
    'https://kimuko11.github.io/unich/im/bg_cyukei.webp',
    'https://kimuko11.github.io/unich/im/bg_kinkei.webp',
    'https://kimuko11.github.io/unich/im/seigun.webp',
    'https://kimuko11.github.io/unich/im/logo_body.webp',
    'https://kimuko11.github.io/unich/im/logo_hd.webp',
    'https://kimuko11.github.io/unich/im/logo_mg.webp',
    'https://kimuko11.github.io/unich/im/logo_st.webp',
    'https://kimuko11.github.io/unich/im/radio_off.webp',
    'https://kimuko11.github.io/unich/im/radio_on.webp',
    'https://kimuko11.github.io/unich/im/ryusei_hidari.webp'
];
const 読み込みリスト = [...標準画像読み込み, ...(window.追加画像読み込み || [])];

function プリロード(対象URL) {
    return new Promise((成功) => {
        const 画像   = new Image();
        画像.src     = 対象URL;
        画像.onload  = 成功;
        画像.onerror = 成功; // エラーでも
    });
}

function ページオープン() {
    const 暗幕 = document.getElementById('暗幕');
    if (暗幕 && !暗幕.classList.contains('読み込み完了')) { 暗幕.classList.add('読み込み完了'); }
}

Promise.all(読み込みリスト.map(プリロード)).then(() => { ページオープン(); });
setTimeout(() => { ページオープン(); }, 3000); // 3秒経過で強制


// 🎛️宇宙視差背景の計算

let 画面横幅 = window.innerWidth;

function 視差背景の計算() {
    const 画面縦幅 = window.innerHeight;
    const 全体縦幅 = document.documentElement.scrollHeight;
    const 最大距離 = Math.max(0, 全体縦幅 - 画面縦幅);
    const 速度倍率 = 0.04;
    const 遠景移動 = Math.round(最大距離 * 速度倍率); // 例：最大距離が 1000px の場合、遠景は -40px 移動
    const 視差速度 = -遠景移動;
    const 近景移動 = 遠景移動 * 9;
    const ずれ縦幅 = 画面縦幅 + 近景移動 + 100;       // 背景が途切れないための高さ + 100pxの余裕

    document.documentElement.style.setProperty('--視差速度', `${視差速度}px`);
    document.documentElement.style.setProperty('--ずれ縦幅', `${ずれ縦幅}px`);
}

window.addEventListener('load', () => { // ページ読み込み完了 (DOMContentLoadedより完全読み込み)
    画面横幅 = window.innerWidth;
    視差背景の計算();
});

window.addEventListener('resize', () => {
    if (window.innerWidth === 画面横幅) return; // リサイズ時、画面横幅が前回と同じなら何もしない (モバイルバーの出入りで再計算させない)

    画面横幅 = window.innerWidth;
    視差背景の計算();
});


// 🎛️流星の呼び出し

const 流星レイヤ = document.querySelector('.宇宙レイヤ');

function 流星作成() {
    const 流星 = document.createElement('div');
    流星.classList.add('流星');

    const 反転 = Math.random() < 0.5;

    if (反転) {
        流星.classList.add('反転');
        流星.style.left = `${Math.random() * window.innerWidth  * 0.5}px`; // 画面左から出現
        流星.style.top  = `${Math.random() * window.innerHeight * 0.8}px`;
    } else {
        流星.style.left = `${Math.random() * window.innerWidth  * 0.5 + window.innerWidth * 0.5}px`; // 画面右から出現
        流星.style.top  = `${Math.random() * window.innerHeight * 0.8}px`;
    }

    流星レイヤ.appendChild(流星);

    setTimeout(() => { 流星.remove(); }, 1000); // 1秒で消去
}

function 流星出現() {
    const 出現間隔 = Math.random() * 59000 + 1000; // 1～60秒に1回出現

    setTimeout(() => {
        流星作成();
        流星出現();
    }, 出現間隔);
}

流星出現();


// 🎛️設定の初期値

let スライダーボイス音量 = 4;
let スライダー効果音量   = 4;
let スライダー文字サイズ = 4;
let スライダー画像サイズ = 4;
let スライダー文字速度   = 4;
let スライダーアニメ速度 = 4;
let スイッチ光の効果     = true;
let スイッチ登場アニメ   = true;
let スイッチ表情アニメ   = true;
let スイッチ表示範囲     = false;

// ▫️計算用の派生変数

let ボイス音量     = スライダーボイス音量 * 0.1;   // 0 〜 0.9  (デフォ 0.4)
let 効果音量       = スライダー効果音量   * 0.05;  // 0 〜 0.45 (デフォ 0.2)
let 設定文字サイズ = 100;
let 設定速度ms     = 90 - スライダー文字速度 * 10; // 0 〜 90ms (デフォ 50ms)


// 🎛️設定の更新

function 設定更新() {
    ボイス音量     = スライダーボイス音量 * 0.1;
    効果音量       = スライダー効果音量   * 0.05;
    設定文字サイズ = 100 + (スライダー文字サイズ - 4) * 5;
    document.documentElement.style.fontSize = `${設定文字サイズ}%`;
    document.documentElement.style.setProperty('--画寸', スライダー画像サイズ);
    設定速度ms     = 90 - スライダー文字速度 * 10;
    const アニメ速度 = Math.max(0.1, 1 + (スライダーアニメ速度 - 4) * 0.2); // 0.2 〜 2 (デフォ 1)
    document.documentElement.style.setProperty('--動速', アニメ速度);

    // ▫️bodyにクラス付与と削除

    if (スイッチ光の効果) {
        document.body.classList.remove('消光');
    } else {
        document.body.classList.add('消光');
    }

    if (スイッチ登場アニメ) {
        document.body.classList.remove('即時');
    } else {
        document.body.classList.add('即時');
    }

    if (スイッチ表情アニメ) {
        document.body.classList.remove('停止');
    } else {
        document.body.classList.add('停止');
    }

    if (スイッチ表示範囲) {
        document.body.classList.add('表示');
    } else {
        document.body.classList.remove('表示');
    }
}


// 🎛️設定の初期化 (設定スライダーとリセットボタン)

function 設定の初期化() {

    const 入力_ボイス音量 = document.getElementById('ボイス音量');
    const 入力_効果音量   = document.getElementById('効果音量');
    const 入力_文字サイズ = document.getElementById('文字サイズ');
    const 入力_画像サイズ = document.getElementById('画像サイズ');
    const 入力_文字速度   = document.getElementById('文字速度');
    const 入力_アニメ速度 = document.getElementById('アニメ速度');
    const 選択_光の効果   = document.getElementById('光の効果');
    const 選択_登場アニメ = document.getElementById('登場アニメ');
    const 選択_表情アニメ = document.getElementById('表情アニメ');
    const 選択_表示範囲   = document.getElementById('表示範囲');
    const リセット        = document.getElementById('リセット');

    const 低スペ端末 = 低スペ端末判定();

    const 初期値_ボイス音量 = 4;
    const 初期値_効果音量   = 4;
    const 初期値_文字サイズ = 4;
    const 初期値_画像サイズ = 4;
    const 初期値_文字速度   = 低スペ端末 ? 9 : 4; // 低スペック端末なら最速に
    const 初期値_アニメ速度 = 4;
    const 初期値_光の効果   = true;
    const 初期値_登場アニメ = true;
    const 初期値_表情アニメ = true;
    const 初期値_表示範囲   = false;

    // ▫️ストレージ保存用のKEY名

    const KEY_ボイス音量 = 'site_voice_vol';
    const KEY_効果音量   = 'site_se_vol';
    const KEY_文字サイズ = 'site_text_size';
    const KEY_画像サイズ = 'site_img_size';
    const KEY_文字速度   = 'site_text_sp';
    const KEY_アニメ速度 = 'site_anime_sp';
    const KEY_光の効果   = 'site_glow_effect';
    const KEY_登場アニメ = 'site_app_anime';
    const KEY_表情アニメ = 'site_face_anime';
    const KEY_表示範囲   = 'site_view_span';

    // ▫️保存データの読み込み（無ければデフォルト値）

    const 保存_ボイス音量 = localStorage.getItem(KEY_ボイス音量);
    const 保存_効果音量   = localStorage.getItem(KEY_効果音量);
    const 保存_文字サイズ = localStorage.getItem(KEY_文字サイズ);
    const 保存_画像サイズ = localStorage.getItem(KEY_画像サイズ);
    const 保存_文字速度   = localStorage.getItem(KEY_文字速度);
    const 保存_アニメ速度 = localStorage.getItem(KEY_アニメ速度);
    const 保存_光の効果   = localStorage.getItem(KEY_光の効果);
    const 保存_登場アニメ = localStorage.getItem(KEY_登場アニメ);
    const 保存_表情アニメ = localStorage.getItem(KEY_表情アニメ);
    const 保存_表示範囲   = localStorage.getItem(KEY_表示範囲);

    スライダーボイス音量 = 保存_ボイス音量 !== null ? parseInt(保存_ボイス音量, 10) : 初期値_ボイス音量;
    スライダー効果音量   = 保存_効果音量   !== null ? parseInt(保存_効果音量,   10) : 初期値_効果音量;
    スライダー文字サイズ = 保存_文字サイズ !== null ? parseInt(保存_文字サイズ, 10) : 初期値_文字サイズ;
    スライダー画像サイズ = 保存_画像サイズ !== null ? parseInt(保存_画像サイズ, 10) : 初期値_画像サイズ;
    スライダー文字速度   = 保存_文字速度   !== null ? parseInt(保存_文字速度,   10) : 初期値_文字速度;
    スライダーアニメ速度 = 保存_アニメ速度 !== null ? parseInt(保存_アニメ速度, 10) : 初期値_アニメ速度;
    スイッチ光の効果     = 保存_光の効果   !== null ? 保存_光の効果   === 'true'    : 初期値_光の効果;
    スイッチ登場アニメ   = 保存_登場アニメ !== null ? 保存_登場アニメ === 'true'    : 初期値_登場アニメ;
    スイッチ表情アニメ   = 保存_表情アニメ !== null ? 保存_表情アニメ === 'true'    : 初期値_表情アニメ;
    スイッチ表示範囲     = 保存_表示範囲   !== null ? 保存_表示範囲   === 'true'    : 初期値_表示範囲;

    // ▫️スライダーと数値に初期値を反映

    if (入力_ボイス音量) {
        入力_ボイス音量.value = スライダーボイス音量;
        const 表示 = 入力_ボイス音量.nextElementSibling;
        if (表示) 表示.textContent = スライダーボイス音量;

        入力_ボイス音量.addEventListener('input', (e) => {
            スライダーボイス音量 = parseInt(e.target.value, 10);
            const 表示 = e.target.nextElementSibling;
            if (表示) 表示.textContent = e.target.value;
            localStorage.setItem(KEY_ボイス音量, スライダーボイス音量); // 変更時にブラウザ保存
            設定更新();
        });
    }

    if (入力_効果音量) {
        入力_効果音量.value = スライダー効果音量;
        const 表示 = 入力_効果音量.nextElementSibling;
        if (表示) 表示.textContent = スライダー効果音量;

        入力_効果音量.addEventListener('input', (e) => {
            スライダー効果音量 = parseInt(e.target.value, 10);
            const 表示 = e.target.nextElementSibling;
            if (表示) 表示.textContent = e.target.value;
            localStorage.setItem(KEY_効果音量, スライダー効果音量);
            設定更新();
        });
    }

    if (入力_文字サイズ) {
        入力_文字サイズ.value = スライダー文字サイズ;
        const 表示 = 入力_文字サイズ.nextElementSibling;
        if (表示) 表示.textContent = スライダー文字サイズ;

        入力_文字サイズ.addEventListener('input', (e) => {
            スライダー文字サイズ = parseInt(e.target.value, 10);
            const 表示 = e.target.nextElementSibling;
            if (表示) 表示.textContent = e.target.value;
            localStorage.setItem(KEY_文字サイズ, スライダー文字サイズ);
            設定更新();
        });
    }

    if (入力_画像サイズ) {
        入力_画像サイズ.value = スライダー画像サイズ;
        const 表示 = 入力_画像サイズ.nextElementSibling;
        if (表示) 表示.textContent = スライダー画像サイズ;

        入力_画像サイズ.addEventListener('input', (e) => {
            スライダー画像サイズ = parseInt(e.target.value, 10);
            const 表示 = e.target.nextElementSibling;
            if (表示) 表示.textContent = e.target.value;
            localStorage.setItem(KEY_画像サイズ, スライダー画像サイズ);
            設定更新();
        });
    }

    if (入力_文字速度) {
        入力_文字速度.value = スライダー文字速度;
        const 表示 = 入力_文字速度.nextElementSibling;
        if (表示) 表示.textContent = スライダー文字速度;

        入力_文字速度.addEventListener('input', (e) => {
            スライダー文字速度 = parseInt(e.target.value, 10);
            const 表示 = e.target.nextElementSibling;
            if (表示) 表示.textContent = e.target.value;
            localStorage.setItem(KEY_文字速度, スライダー文字速度);
            設定更新();
        });
    }

    if (入力_アニメ速度) {
        入力_アニメ速度.value = スライダーアニメ速度;
        const 表示 = 入力_アニメ速度.nextElementSibling;
        if (表示) 表示.textContent = スライダーアニメ速度;

        入力_アニメ速度.addEventListener('input', (e) => {
            スライダーアニメ速度 = parseInt(e.target.value, 10);
            const 表示 = e.target.nextElementSibling;
            if (表示) 表示.textContent = e.target.value;
            localStorage.setItem(KEY_アニメ速度, スライダーアニメ速度);
            設定更新();
        });
    }

    if (選択_光の効果) {
        選択_光の効果.checked = スイッチ光の効果;

        選択_光の効果.addEventListener('change', (e) => {
            スイッチ光の効果 = e.target.checked;
            localStorage.setItem(KEY_光の効果, スイッチ光の効果);
            設定更新();
        });
    }

    if (選択_登場アニメ) {
        選択_登場アニメ.checked = スイッチ登場アニメ;

        選択_登場アニメ.addEventListener('change', (e) => {
            スイッチ登場アニメ = e.target.checked;
            localStorage.setItem(KEY_登場アニメ, スイッチ登場アニメ);
            設定更新();
        });
    }

    if (選択_表情アニメ) {
        選択_表情アニメ.checked = スイッチ表情アニメ;

        選択_表情アニメ.addEventListener('change', (e) => {
            スイッチ表情アニメ = e.target.checked;
            localStorage.setItem(KEY_表情アニメ, スイッチ表情アニメ);
            設定更新();
        });
    }

    if (選択_表示範囲) {
        選択_表示範囲.checked = スイッチ表示範囲;

        選択_表示範囲.addEventListener('change', (e) => {
            スイッチ表示範囲 = e.target.checked;
            localStorage.setItem(KEY_表示範囲, スイッチ表示範囲);
            設定更新();

            const 入力上 = document.getElementById('非表示上');
            const 入力下 = document.getElementById('非表示下');
            if (入力上.value || 入力下.value ) 範囲リセット();
        });
    }

    // ▫️設定とロゴのふきだし開閉、ついでにロゴの半縮

    const ラジオ = document.getElementById('ラジオ');
    if (ラジオ) {
        ラジオ.addEventListener('click', (e) => {
            e.stopPropagation();
            設定.classList.toggle('展開');
        });

        document.addEventListener('click', (e) => {
            if (!設定.contains(e.target)) { 設定.classList.remove('展開'); } // 設定の外をタップしたら閉じる
        });
    }

    const ロゴ = document.getElementById('ロゴ');
    if (ロゴ) {
        ロゴ.addEventListener('click', (e) => {
            if (e.target.closest('.ヘッダ💬')) return;
            e.stopPropagation();
            ロゴ.classList.toggle('展開');
        });

        document.addEventListener('click', (e) => {
            if (!ロゴ.contains(e.target)) { ロゴ.classList.remove('展開'); } // ロゴの外をタップしたら閉じる
        });

        document.addEventListener('scroll', () => { // スクロール検知
            if (window.scrollY > 0) {
                ロゴ.classList.add('巻送');
            } else {
                ロゴ.classList.remove('巻送');
            }
        });
    }

    // ▫️リセットボタン（保存値を削除して初期化）

    if (リセット) {

        // 保存値の削除

        リセット.addEventListener('click', () => {
            localStorage.removeItem(KEY_ボイス音量);
            localStorage.removeItem(KEY_効果音量);
            localStorage.removeItem(KEY_文字サイズ);
            localStorage.removeItem(KEY_画像サイズ);
            localStorage.removeItem(KEY_文字速度);
            localStorage.removeItem(KEY_アニメ速度);
            localStorage.removeItem(KEY_光の効果);
            localStorage.removeItem(KEY_登場アニメ);
            localStorage.removeItem(KEY_表情アニメ);

            // 初期化

            if (入力_ボイス音量) {
                入力_ボイス音量.value = 初期値_ボイス音量;
                スライダーボイス音量  = 初期値_ボイス音量;
                const 表示 = 入力_ボイス音量.nextElementSibling;
                if (表示) 表示.textContent = 初期値_ボイス音量;
            }

            if (入力_効果音量) {
                入力_効果音量.value = 初期値_効果音量;
                スライダー効果音量  = 初期値_効果音量;
                const 表示 = 入力_効果音量.nextElementSibling;
                if (表示) 表示.textContent = 初期値_効果音量;
            }

            if (入力_文字サイズ) {
                入力_文字サイズ.value = 初期値_文字サイズ;
                スライダー文字サイズ  = 初期値_文字サイズ;
                const 表示 = 入力_文字サイズ.nextElementSibling;
                if (表示) 表示.textContent = 初期値_文字サイズ;
            }

            if (入力_画像サイズ) {
                入力_画像サイズ.value = 初期値_画像サイズ;
                スライダー画像サイズ  = 初期値_画像サイズ;
                const 表示 = 入力_画像サイズ.nextElementSibling;
                if (表示) 表示.textContent = 初期値_画像サイズ;
            }

            if (入力_文字速度) {
                入力_文字速度.value = 初期値_文字速度;
                スライダー文字速度  = 初期値_文字速度;
                const 表示 = 入力_文字速度.nextElementSibling;
                if (表示) 表示.textContent = 初期値_文字速度;
            }

            if (入力_アニメ速度) {
                入力_アニメ速度.value = 初期値_アニメ速度;
                スライダーアニメ速度  = 初期値_アニメ速度;
                const 表示 = 入力_アニメ速度.nextElementSibling;
                if (表示) 表示.textContent = 初期値_アニメ速度;
            }

            if (選択_光の効果) {
                選択_光の効果.checked = 初期値_光の効果;
                スイッチ光の効果      = 初期値_光の効果;
            }

            if (選択_登場アニメ) {
                選択_登場アニメ.checked = 初期値_登場アニメ;
                スイッチ登場アニメ      = 初期値_登場アニメ;
            }

            if (選択_表情アニメ) {
                選択_表情アニメ.checked = 初期値_表情アニメ;
                スイッチ表情アニメ      = 初期値_表情アニメ;
            }

            設定更新();
        });
    } // リセット ここまで

    設定更新(); // 初回の反映
};


// 🎛️低スペック端末の判定

function 低スペ端末判定() {
    const 識別文字 = navigator.userAgent;
    const アップル = /iPhone|iPad|iPod/.test(識別文字) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    if (アップル) {
        const 一致 = 識別文字.match(/OS (\d+)_/);
        if (一致 && 一致[1]) return parseInt(一致[1], 10) <= 15; // iOS 15 以下なら
        if (!window.structuredClone) return true;                // structuredClone は iOS 15.4 以降で導入
        return false;
    }

    const メモリ = navigator.deviceMemory; 
    const コア数 = navigator.hardwareConcurrency;
    if ((メモリ && メモリ < 4) || (コア数 && コア数 <= 4)) return true; // メモリ 4GB 未満、または CPU 4コア以下なら
    return false;
}


// 🎛️操作環境の判定

function 操作環境の判定() {
    const 操作環境 = window.matchMedia('(pointer: fine)').matches; // ポインティングデバイスを使っているなら

    if (操作環境) {
        const 操作一覧 = document.querySelectorAll('.操作');
        操作一覧.forEach(要素 => { 要素.textContent = 'クリック'; });

        const 機器一覧 = document.querySelectorAll('.機器');
        機器一覧.forEach(要素 => { 要素.textContent = '🖱'; });

        const 操作一覧2 = document.querySelectorAll('.操作2');
        操作一覧2.forEach(要素 => { 要素.textContent = '(もしくはキータッチ⌨)'; });
    }
};


// 🎛️キャラ一覧

const キャラ一覧 = document.querySelectorAll('.🥸, .🐰, .👩🏻, .🗣️');

// ▫️エリアのクラスからキャラ判定

function キャラ取得(エリア) {
    if (エリア.classList.contains('🥸')) return 'ドク';
    if (エリア.classList.contains('🐰')) return 'ユニ';
    return '第三';
}

// ▫️エリアのクラスから「身体アニメ管理用の種別」を判定

function 種別取得(エリア) {
    for (const 種別 of ['🥸', '🐰', '👩🏻', '🗣️']) {
        if (エリア.classList.contains(種別)) return 種別;
    }
    return '__既定__';
}


// 🎛️キャラの画面内登場の監視

// ▫️threshold (デフォ 1) をふきだし200文字超過から20文字ごとに 0.05 減算

function 閾値計算(エリア) {
    const ふきだし = エリア.querySelector('.💬');
    if (!ふきだし) return 1;

    const 文字数    = ふきだし.textContent.trim().length;
    const 基準文字数 = 200;
    const 一行文字数 = 20;

    if (文字数 <= 基準文字数) {
        return 1;
    }

    const 超過文字数 = 文字数 - 基準文字数;
    const 減算分    = (超過文字数 / 一行文字数) * 0.05;
    const 計算閾値  = 1 - 減算分;

    return Math.max(0.5, 計算閾値); // 最小で 0.5 まで
}

// ▫️画面外アニメの停止・再開

const 画面外停止監視 = new IntersectionObserver((項目一覧) => {
    項目一覧.forEach((項目) => {
        if (項目.isIntersecting) {
            項目.target.classList.remove('画面外'); // アニメ再開
        } else {
            項目.target.classList.add('画面外');    // アニメ停止
        }
    });
}, {
    rootMargin: '100px 0px 100px 0px' // 上下に100px 感知の余裕
});

const 停止監視対象一覧 = [ // 当初、停止再開させるのはキャラ内だけだったが、外のアニメにも適用
    ...キャラ一覧,
    ...document.querySelectorAll('.外停, .見出頭, .見出文, .ネオン') // アニメクラスと一緒に「外停」クラスを付与すればOK
];

停止監視対象一覧.forEach((要素) => {
    画面外停止監視.observe(要素);
});

// ▫️初回登場トリガー用 ＆ 常時監視の登録

const 登場指定時間 = body要素 ? parseInt(body要素.dataset["登場"], 10) : NaN;
const 指定基準時間 = !isNaN(登場指定時間) ? 登場指定時間 : 0; // 指定時間がない場合は即登場
const 登場基準時間 = 開発用フラグ ? 0 : 指定基準時間;         // 開発モード中も即登場

キャラ一覧.forEach((エリア) => {
    const 計算済threshold = 閾値計算(エリア);

    const 個別監視 = new IntersectionObserver((項目一覧) => {
        項目一覧.forEach((項目) => {
            if (項目.isIntersecting) {
                const 経過時刻 = performance.now() - ページ開始時刻;
                const 現在倍率 = アニメ速度取得();
                const 登場時刻 = 登場基準時間 / 現在倍率;
                const 残り時刻 = 登場時刻 - 経過時刻;

                const 登場実行 = () => {
                    待機リスト.push(項目.target);
                    個別監視.unobserve(項目.target); // 一度検知したら初回登場監視は解除
                    次キャラ処理();
                };

                if (残り時刻 > 0) {
                    setTimeout(登場実行, 残り時刻);
                } else {
                    登場実行();
                }
            }
        });
    }, { threshold: 計算済threshold });

    個別監視.observe(エリア);
});


// 🎛️「上から順番に登場 → セリフ」を管理する待機キュー (高速スクロール対策)

const 待機リスト     = [];
const 最終登場エリア = {};
let 表示処理中       = false;

function 並び替え(リスト) {
    return リスト.sort((a, b) => {
        const 位置関係 = a.compareDocumentPosition(b);
        return 位置関係 & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
}

function 登場効果音(エリア) {
    if (エリア && エリア.classList.contains('激情')) {
        return {
            パス: 'https://kimuko11.github.io/unich/se/slide_h.mp3',
            音量倍率: 0.3
        };
    }
    if (エリア && エリア.classList.contains('感情')) {
        return {
            パス: 'https://kimuko11.github.io/unich/se/slide_m.mp3',
            音量倍率: 0.25
        };
    }
    return {
        パス: 'https://kimuko11.github.io/unich/se/slide_l.mp3',
        音量倍率: 0.2
    };
}

function 次キャラ処理() {
    if (表示処理中 || 待機リスト.length === 0) return;

    並び替え(待機リスト);
    const エリア = 待機リスト.shift();
    表示処理中 = true;

    const 種別       = 種別取得(エリア);
    const 前回エリア = 最終登場エリア[種別];
    if (前回エリア && 前回エリア !== エリア) {
        身体アニメ終了(前回エリア);
    }
    最終登場エリア[種別] = エリア;

    const キャラ画 = エリア.querySelector('.👤');
    const ふきだし = エリア.querySelector('.💬');

    キャラ画.classList.add('登場');
    ふきだし.classList.add('発話');

    if (初回タップ済み && スイッチ登場アニメ && ふきだし) { // 未タップか登場アニメOFFなら登場効果音はスキップ
        const { パス, 音量倍率 } = 登場効果音(エリア);
        if (typeof 効果音再生 === 'function') {
            効果音再生(パス, 音量倍率);
        }
    }

    // ▫️セリフ開始の共通処理

    function セリフ開始() {
        ふきだし.style.setProperty('--横幅', `${ふきだし.offsetWidth}`); // ふきだしを均等にフワフワさせるため取得
        ふきだし.style.setProperty('--縦幅', `${ふきだし.offsetHeight}`);

        if (初回タップ済み && スイッチ表情アニメ) { // 未タップか表情アニメOFFなら効果音はスキップ
            const 効果音パス = ふきだし.dataset["効音"];
            if (効果音パス) {
                const 音量倍率 = parseFloat(ふきだし.dataset["音量"] || '1'); // data-音量 未設定時は 1
                const 待機秒   = parseFloat(ふきだし.dataset["待機"] || '0'); // data-待機 未設定時は 0
                
                if (待機秒 > 0) {
                    const アニメ速度倍率 = アニメ速度取得();
                    const 遅延ms = (待機秒 * 1000) / アニメ速度倍率; // アニメ速度に追従して変動
                    setTimeout(() => {
                        効果音再生(効果音パス, 音量倍率);
                    }, 遅延ms);
                } else {
                    効果音再生(効果音パス, 音量倍率); // 即時再生
                }
            }
        }

        セリフ表示(エリア, () => {
            表示処理中 = false;
            次キャラ処理();
        });
    }

// ▫️登場アニメONなら transitionend を待つ

    let 画像完了     = false;
    let ふきだし完了 = false;

    function 完了チェック() {
        if (画像完了 && ふきだし完了) {
            セリフ開始();
        }
    }

    // ▫️キャラ画の移動（transform）完了を監視
    
    function キャラ画登場完了(イベント) {
        if (イベント && イベント.propertyName !== 'transform') return;
        if (画像完了) return;
        画像完了 = true;
        キャラ画.removeEventListener('transitionend', キャラ画登場完了);
        完了チェック();
    }

    // ▫️ふきだしの拡大（scale）完了を監視

    function ふきだし登場完了(イベント) {
        if (イベント && イベント.propertyName !== 'scale') return;
        if (ふきだし完了) return;
        ふきだし完了 = true;
        ふきだし.removeEventListener('transitionend', ふきだし登場完了);
        完了チェック();
    }

    キャラ画.addEventListener('transitionend', キャラ画登場完了);
    ふきだし.addEventListener('transitionend', ふきだし登場完了);

    // ▫️すでに拡大完了している場合や発火しない場合の保険

    const アニメ速度 = アニメ速度取得();
    const 保険待機時間 = 1000 / アニメ速度; // アニメ速度に合わせた待機ミリ秒

    setTimeout(() => {
        if (!画像完了) {
            画像完了 = true;
            キャラ画.removeEventListener('transitionend', キャラ画登場完了);
        }
        if (!ふきだし完了) {
            ふきだし完了 = true;
            ふきだし.removeEventListener('transitionend', ふきだし登場完了);
        }
        完了チェック();
    }, 保険待機時間);
}


// 🎛️再生付与で作動する表情･身体･口元アニメ (20) */

// ▫️表情アニメ (10) & 身体アニメ (4) & 登場アニメ (2)

function 身体アニメ開始(エリア) {
    エリア.querySelectorAll('.縦伸, .縦開, .拍動, .拍動→目瞬, .発射, .発射→拍動, .発射→微動, .発射→拍微, .横揺, .一転, .👤.伸縮, .👤.伸張, .👤.横揺, .👤.振動, .出現, .消滅').forEach((要素) => {
        要素.style.animation  = '';
        要素.style.rotate     = '';
        要素.style.scale      = '';
        要素.style.transition = '';
        要素.classList.add('再生');
    });
}

// ▫️身体アニメ終了 (次のターン)

function 身体アニメ終了(エリア) {
    エリア.querySelectorAll('.👤.伸縮, .👤.伸張').forEach((要素) => {
        要素.classList.remove('再生');
        const 反転 = getComputedStyle(要素).getPropertyValue('--反転').trim() || '1';
        ニュートラル復帰(要素, 'scale', `${反転} 1`);
    });

    エリア.querySelectorAll('.👤.横揺').forEach((要素) => {
        要素.classList.remove('再生');
        ニュートラル復帰(要素, 'rotate', '0deg');
    });

    エリア.querySelectorAll('.👤.振動').forEach((要素) => {
        要素.classList.remove('再生');
    });
}

// ▫️口元アニメ (4)

function 口元アニメ開始(エリア) {
    エリア.querySelectorAll('.パク, .ピク, .開口, .閉口').forEach((要素) => {
        要素.style.animation  = '';
        要素.style.rotate     = '';
        要素.style.scale      = '';
        要素.style.transition = '';
        要素.classList.add('再生');
    });
}

// ▫️口元アニメ終了 (文字送り終了)

function 口元アニメ終了(エリア) {
    エリア.querySelectorAll('.パク, .ピク, .開口, .閉口').forEach((要素) => {
        要素.classList.remove('再生');
        ニュートラル復帰(要素, 'scale', '1');
    });
}

// ▫️アニメ終了時のニュートラル復帰

function ニュートラル復帰(要素, プロパティ, 目標値, 秒数 = 0.1) {
    const 現在値 = getComputedStyle(要素)[プロパティ];

    要素.style.animation  = 'none';
    要素.style.transition = 'none';
    要素.style[プロパティ] = 現在値;

    void 要素.offsetWidth;

    要素.style.transition = `${プロパティ} ${秒数}s ease-out`;
    要素.style[プロパティ] = 目標値;
}


// 🎛️文字分解（ふきだし内のHTML構造を保ったまま、文字を1つずつ<span class="文字">に分解。ト書きは除外）

function 文字分解(要素) {
    const 文字一覧 = [];

    function 走査(元ノード, 複製先, 継承速度, 継承声量) {
        元ノード.childNodes.forEach((子ノード) => {
            if (子ノード.nodeType === Node.TEXT_NODE) {
                const 整形文字 = 子ノード.textContent.replace(/\s+/g, ' ');
                [...整形文字].forEach((文字) => {
                    const 文字span = document.createElement('span');
                    文字span.className   = '文字';
                    文字span.textContent =  文字;
                    if (継承速度 !== undefined) 文字span.dataset["速度"] = 継承速度;
                    if (継承声量 !== undefined) 文字span.dataset["声量"] = 継承声量;
                    複製先.appendChild(文字span);
                    文字一覧.push(文字span);
                });
            } else if (子ノード.nodeType === Node.ELEMENT_NODE) {
                if (子ノード.classList.contains('ト書き上') || 子ノード.classList.contains('ト書き下')) {
                    const 複製ト書き = 子ノード.cloneNode(true);
                    複製先.appendChild(複製ト書き);
                    return;
                }

                if (子ノード.tagName === 'RT') {
                    const 複製ルビ = 子ノード.cloneNode(true);
                    複製ルビ.classList.add('ルビ');
                    複製先.appendChild(複製ルビ);
                    return;
                }

                if (子ノード.tagName === 'BR') {
                    const 改行要素 = document.createElement('br');
                    [...子ノード.attributes].forEach((属性) => {
                        改行要素.setAttribute(属性.name, 属性.value);
                    });
                    複製先.appendChild(改行要素);
                    文字一覧.push(改行要素); // 改行タグは配列の順番に組み込む
                } else {
                    const 複製要素 = document.createElement(子ノード.tagName);
                    [...子ノード.attributes].forEach((属性) => {
                        複製要素.setAttribute(属性.name, 属性.value);
                    });
                    複製先.appendChild(複製要素);
                    const 次速度 = 子ノード.dataset && 子ノード.dataset["速度"] !== undefined
                        ? 子ノード.dataset["速度"]
                        : 継承速度;
                    const 次声量 = 子ノード.dataset && 子ノード.dataset["声量"] !== undefined
                        ? 子ノード.dataset["声量"]
                        : 継承声量;
                    走査(子ノード, 複製要素, 次速度, 次声量);
                }
            }
        });
    }

    const 元の内容 = 要素.cloneNode(true);
    要素.innerHTML = '';
    走査(元の内容, 要素, undefined, undefined);
    return 文字一覧;
}


// 🎛️セリフ表示（速度変更やタメ時間、設定の即時変更にも対応）

function セリフ表示(エリア, 完了コールバック) {
    const ふきだし   = エリア.querySelector('.💬');
    const モノローグ = ふきだし.classList.contains('無声');
    const キャラ     = キャラ取得(エリア);
    const 文字一覧   = 文字分解(ふきだし);

    const 速度倍率   = parseFloat(ふきだし.dataset["速度"] || '1');   // data-速度 (未設定時 1)
    const タメ文字数 = parseInt(ふきだし.dataset["タメ"] || '0', 10); // data-タメ (未設定時 0)

    // ▫️エリアクラス(なし/感情/激情)からボイス変動を指定
    
    let ボイス変動率 = 0.02; // デフォ平静
    if (エリア.classList.contains('感情')) {
        ボイス変動率 = 0.03;
    } else if (エリア.classList.contains('激情')) {
        ボイス変動率 = 0.05;
    }

    // ▫️ト書き下の表示関数

    function ト書き下表示() {
        const ト書き下 = ふきだし.querySelector('.ト書き下');
        if (ト書き下) {
            ト書き下.classList.add('済');
        }
    }

    身体アニメ開始(エリア);

    if (!モノローグ) 口元アニメ開始(エリア);

    let 現在位置     = 0;
    let タイマID     = null;
    let 前回発音時刻 = 0; // ボイス速度上限を制御するため
    let 口元一時停止 = false;

    // ▫️️1文字進めるステップ関数

    function 次文字表示() {
        if (設定速度ms <= 0 || 速度倍率 <=0 || !スイッチ登場アニメ) { // 速度 0ms以下か、登場アニメOFFの場合、待ち時間なしで全表示＆即完了
            for (let i = 現在位置; i < 文字一覧.length; i++) {
                if (文字一覧[i].nodeType === Node.ELEMENT_NODE && 文字一覧[i].tagName === 'SPAN') {
                    文字一覧[i].classList.add('済');
                    const ルビ親 = 文字一覧[i].closest('ruby');
                    if (ルビ親) {
                        ルビ親.querySelectorAll('rt').forEach((ルビ要素) => {
                            ルビ要素.classList.add('済');
                        });
                    }
                }
            }
            if (!モノローグ) 口元アニメ終了(エリア);
            口元一時停止 = false;
            ト書き下表示();
            完了コールバック();
            return;
        }

        if (現在位置 >= 文字一覧.length + タメ文字数) { // 表示文字 + タメ文字数 全終了
            if (!モノローグ && 口元一時停止) {
                口元アニメ終了(エリア);
                口元一時停止 = false;
            }
            完了コールバック();
            return;
        }

        let 次の遅延 = 設定速度ms * 速度倍率;

        if (現在位置 < 文字一覧.length) {
            const 対象 = 文字一覧[現在位置];

            if (対象.tagName === 'BR') {
                if (!モノローグ && !口元一時停止) {
                    口元アニメ終了(エリア);
                    口元一時停止 = true;
                }
                const 標準倍率     = 5; // 標準の改行タメ文字数
                const 指定倍率     = parseFloat(対象.dataset["タメ"]);
                const 改行タメ倍率 = Number.isFinite(指定倍率) ? 指定倍率 : 標準倍率;
                次の遅延 = (設定速度ms * 速度倍率) * 改行タメ倍率;
            } else {
                if (!モノローグ && 口元一時停止) {
                    口元アニメ開始(エリア);
                    口元一時停止 = false;
                }
                対象.classList.add('済'); // 通常の文字要素の場合

                const ルビ親 = 対象.closest('ruby');
                if (ルビ親) {
                    ルビ親.querySelectorAll('rt').forEach((ルビ要素) => {
                        ルビ要素.classList.add('済');
                    });
                }

                const 文字速度倍率 = parseFloat(対象.dataset["速度"]);
                const 有効速度倍率 = Number.isFinite(文字速度倍率) ? 速度倍率 * 文字速度倍率 : 速度倍率;
                次の遅延 = 設定速度ms * 有効速度倍率;

                if (対象.textContent !== ' ') {
                    const 現在時刻 = performance.now();
                    if (現在時刻 - 前回発音時刻 >= 30) { // 前回の発音から30ms以上経過なら再生
                        const 基準音量倍率 = parseFloat(ふきだし.dataset["声量"] || '1'); // data-声量 未設定時は 1
                        const 文字声量倍率 = parseFloat(対象.dataset["声量"]);
                        const 有効音量倍率 = Number.isFinite(文字声量倍率) ? 基準音量倍率 * 文字声量倍率 : 基準音量倍率;
                        ボイス再生(キャラ, ボイス変動率, 有効音量倍率);
                        前回発音時刻 = 現在時刻;
                    }
                }
            }

            if (現在位置 === 文字一覧.length - 1) { // 最後の1文字を表示し終えた瞬間
                if (!モノローグ) 口元アニメ終了(エリア);
                口元一時停止 = false;
                ト書き下表示();
            }
        }

        let 句点タメ = 0;
        if (現在位置 < 文字一覧.length) {
            if (文字一覧[現在位置].textContent === '､' || 文字一覧[現在位置].textContent === '…' || 文字一覧[現在位置].textContent === ' ') {
                句点タメ = 次の遅延 * 3; // 3文字分のタメ
            }
        }

        現在位置++;

        タイマID = setTimeout(次文字表示, 次の遅延 + 句点タメ); // 毎回その時点の「設定速度ms」を取得して次のタイマを設定
    }

    次文字表示();
}


// 🎛️表示範囲の絞り込み（開発用）

// ▫️表示範囲の更新と保存

function 表示範囲更新() {
    const 入力上 = document.getElementById('非表示上');
    const 入力下 = document.getElementById('非表示下');
    if (!入力上 || !入力下) return;

    const 値上 = 入力上.value;
    const 値下 = 入力下.value;

    if (値上 !== '') {
        localStorage.setItem('preview_from', 値上); // ブラウザに設定値を保存
    } else {
        localStorage.removeItem('preview_from');    // 空文字の場合は削除
    }

    if (値下 !== '') {
        localStorage.setItem('preview_to', 値下);
    } else {
        localStorage.removeItem('preview_to');
    }

    表示制御(値上, 値下);
}

// ▫️表示・非表示の切り替え

function 表示制御(値上, 値下) {
    const 上数値 = parseInt(値上, 10);
    const 下数値 = parseInt(値下, 10);

    const 上あり = !isNaN(上数値);
    const 下あり = !isNaN(下数値);

    const セリフ一覧 = document.querySelectorAll('.対話枠 > div');
    const 総数 = セリフ一覧.length;

    let 開始位置 = 1;
    let 終了位置 = 総数;

    if (上あり && 下あり) { // フォームの入力状況に応じた範囲判定
        開始位置 = Math.min(上数値, 下数値);
        終了位置 = Math.max(上数値, 下数値);
    } else if (上あり) {
        開始位置 = 上数値;
        終了位置 = 上数値;
    } else if (下あり) {
        開始位置 = 下数値;
        終了位置 = 下数値;
    }

    const 絞り込み有効 = 上あり || 下あり;

    セリフ一覧.forEach((el, index) => { // 範囲の制御
        const 番号 = index + 1;
        if (番号 >= 開始位置 && 番号 <= 終了位置) {
            el.style.display = '';

            if (絞り込み有効 && 番号 === 開始位置) { // 絞り込み表示中、かつ「表示範囲の先頭」の場合のみ margin-top を補正
                el.style.marginTop = '0px';
            } else {
                el.style.marginTop = ''; // 通常時のCSSに戻す
            }
        } else {
            el.style.display = 'none';
            el.style.marginTop = '';     // 非表示時は元に戻す
        }
    });

    // 入力が1つでもあればメインコンテンツより上は隠す
    const トップコンテンツ = document.querySelectorAll('main > :not(.対話枠):not(.初期略):not(.宇宙レイヤ), #ロゴ');

    トップコンテンツ.forEach(el => {
        if (絞り込み有効) {
            el.style.display = 'none';
        } else {
            el.style.display = '';
        }
    });
}

// ▫️ページ読み込み時の復元

let 表示遅延タイマ = null;

function 表示範囲の初期化() {
    const 入力上 = document.getElementById('非表示上');
    const 入力下 = document.getElementById('非表示下');

    if (入力上 && 入力下) {
        const 保存上 = localStorage.getItem('preview_from') || ''; // 保存された値があれば復元
        const 保存下 = localStorage.getItem('preview_to')   || '';

        入力上.value = 保存上;
        入力下.value = 保存下;

        表示制御(保存上, 保存下); // 復元された値で初回表示を切り替え

        const 遅延付きページ更新 = () => {
            clearTimeout(表示遅延タイマ);
            表示遅延タイマ = setTimeout(() => {
                if (入力上.value !== '') localStorage.setItem('preview_from', 入力上.value);
                else localStorage.removeItem('preview_from');

                if (入力下.value !== '') localStorage.setItem('preview_to', 入力下.value);
                else localStorage.removeItem('preview_to');

                location.reload();
            }, 1000); // 1秒入力が止まったら実行
        };

        入力上.addEventListener('input', 遅延付きページ更新);
        入力下.addEventListener('input', 遅延付きページ更新);
    }
};

// ▫️範囲のリセット

function 範囲リセット() {
    const 入力上 = document.getElementById('非表示上');
    const 入力下 = document.getElementById('非表示下');
    if (入力上) 入力上.value = '';
    if (入力下) 入力下.value = '';

    localStorage.removeItem('preview_from');
    localStorage.removeItem('preview_to');

    location.reload();
}

// ▫️独自スピンボタンによる数値変更

function 数値変更(入力欄, 増減値) {
    const 入力値 = document.getElementById(入力欄);
    if (!入力値) return;

    const セリフ一覧 = document.querySelectorAll('.対話枠 > div');
    const 総数 = セリフ一覧.length;

    let 現在値 = parseInt(入力値.value, 10);

    if (isNaN(現在値)) { // 空欄時に▲▼を押したら最大値からスタート
        現在値 = 総数;
    } else {
        現在値 += 増減値;
    }

    if (現在値 < 1) 現在値 = 1; // 1未満にはならず、最大セリフ数を超えない
    if (総数 > 0 && 現在値 > 総数) 現在値 = 総数;

    入力値.value = 現在値;

    const 入力上 = document.getElementById('非表示上');
    const 入力下 = document.getElementById('非表示下');
    if (入力上 && 入力上.value !== '') localStorage.setItem('preview_from', 入力上.value);
    if (入力下 && 入力下.value !== '') localStorage.setItem('preview_to'  , 入力下.value);

    location.reload();
}