'use client';

// 純黒の宇宙を、前へ進み続けている背景。
//
// 星と輪を3D空間の奥に置き、手前へ通り抜けさせている。
// 平面のアニメーションで近似せず実際に奥行きを持たせているので、
// 「外へ広がる」「近づくほど速い」が遠近計算で自然に付いてくる。
//
// 中身はすべて absolute なので、置いた側で
// position: relative と void-stage クラスを付けて使う。

// 星。位置は疑似乱数で決めるので、描画のたびに配置が変わらない。
const STARS = Array.from({ length: 90 }, (_, i) => {
  const rand = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;

  // 中央付近に集まりすぎないよう、原点から一定以上離す
  const angle = rand(1) * Math.PI * 2;
  const radius = 120 + rand(2) * 900;

  return {
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius * 0.75,
    duration: 5 + rand(3) * 7,
    delay: -rand(4) * 12, // 負の遅延で、開いた瞬間から流れている状態にする
  };
});

// 床に立って奥から流れてくる板。
// 左右に振り分け、板ごとに向きを変えて立体感を出す。
const PANEL_CYCLE = 9;
const PANELS = [
  { x: -520, ry: 26 },
  { x: -330, ry: 18 },
  { x: -240, ry: 12 },
  { x: 240, ry: -12 },
  { x: 330, ry: -18 },
  { x: 520, ry: -26 },
  { x: -700, ry: 32 },
  { x: 700, ry: -32 },
].flatMap((p, i, arr) => [
  { ...p, delay: -(i * PANEL_CYCLE) / arr.length },
  // 同じ位置に半周ずらしてもう1枚。途切れないようにする。
  { x: p.x * 0.86, ry: p.ry, delay: -((i * PANEL_CYCLE) / arr.length + PANEL_CYCLE / 2) },
]);

export function VoidBackground() {
  return (
    // 画面に固定する。
    // ページが縦に長いと、絶対配置のままでは背景がページ全体に
    // 引き伸ばされて拡大表示のようになり、さらに一緒にスクロールしてしまう。
    // 固定すれば、中身だけが背景の上を流れていく。
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <div className="void-3d">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="void-star"
            style={
              {
                '--x': `${s.x}px`,
                '--y': `${s.y}px`,
                animationDuration: `${s.duration}s`,
                animationDelay: `${s.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}

        {PANELS.map((p, i) => (
          <span
            key={`panel-${i}`}
            className="void-panel"
            style={
              {
                '--x': `${p.x}px`,
                '--ry': `${p.ry}deg`,
                animationDuration: `${PANEL_CYCLE}s`,
                animationDelay: `${p.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* 板が立っている床 */}
      <div className="void-floor" />

      {/* 進む先にある光。奥に何かがある感じを作る。 */}
      <div className="core-glow" style={{ opacity: 0.3 }} />
    </div>
  );
}
