import "./SorneLoText.css";

// Design grid (matches the original image proportions)
const VW = 680;
const VH = 288;
const T = 22; // stroke thickness
const W = 84; // letter width
const H = 103; // letter height

const px = (v) => `${(v / VW) * 100}%`;
const py = (v) => `${(v / VH) * 100}%`;

const letters = [
  // s
  {
    x: 12,
    y: 62,
    bars: [
      [0, 0, W, T],
      [0, 0, T, 62],
      [0, 40, W, T],
      [W - T, 40, T, 63],
      [0, H - T, W, T],
    ],
  },
  // o
  {
    x: 117,
    y: 62,
    bars: [
      [0, 0, W, T],
      [0, H - T, W, T],
      [0, 0, T, H],
      [W - T, 0, T, H],
    ],
  },
  // r
  {
    x: 220,
    y: 62,
    bars: [
      [0, 0, T, H],
      [0, 0, 80, T],
      [80 - T, 0, T, 56],
    ],
  },
  // n
  {
    x: 323,
    y: 62,
    bars: [
      [0, 0, T, H],
      [W - T, 0, T, H],
      [0, 0, W, T],
    ],
  },
  // e
  {
    x: 427,
    y: 62,
    bars: [
      [0, 0, W, T],
      [0, 0, T, H],
      [0, 40, W, T],
      [0, H - T, W, T],
      [W - T, 0, T, 56],
    ],
  },
  // l
  {
    x: 530,
    y: 35,
    h: 130,
    bars: [[0, 0, T, 130]],
  },
  // o (accent)
  {
    x: 570,
    y: 62,
    accent: true,
    bars: [
      [0, 0, W, T],
      [0, H - T, W, T],
      [0, 0, T, H],
      [W - T, 0, T, H],
    ],
  },
];

const SorneLoText = () => {
  return (
    <div className="sornelo-wrap">
      {letters.map((letter, i) => {
        const h = letter.h ?? H;
        return (
          <div
            key={i}
            className="letter"
            style={{
              left: px(letter.x),
              top: py(letter.y),
              width: px(W),
              height: py(h),
            }}
          >
            {letter.bars.map(([x, y, w, bh], j) => (
              <span
                key={j}
                className={`bar${letter.accent ? " accent" : ""}`}
                style={{
                  left: `${(x / W) * 100}%`,
                  top: `${(y / h) * 100}%`,
                  width: `${(w / W) * 100}%`,
                  height: `${(bh / h) * 100}%`,
                }}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
};

export default SorneLoText;
