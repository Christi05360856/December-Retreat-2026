import type { CSSProperties } from "react";
import { Bow } from "./art";

type SparkStyle = CSSProperties & Record<`--${string}`, string>;

const BURST: SparkStyle[] = [
  { "--x": "-104px", "--y": "-128px", "--d": "1.0s", "--s": "16px" },
  { "--x": "-62px", "--y": "-170px", "--d": "1.1s", "--s": "12px" },
  { "--x": "-20px", "--y": "-196px", "--d": "1.05s", "--s": "18px" },
  { "--x": "34px", "--y": "-178px", "--d": "1.15s", "--s": "13px" },
  { "--x": "84px", "--y": "-142px", "--d": "1.0s", "--s": "17px" },
  { "--x": "118px", "--y": "-96px", "--d": "1.2s", "--s": "12px" },
  { "--x": "-124px", "--y": "-70px", "--d": "1.25s", "--s": "11px" },
  { "--x": "6px", "--y": "-150px", "--d": "1.3s", "--s": "10px" },
  { "--x": "-84px", "--y": "-96px", "--d": "1.35s", "--s": "9px" },
  { "--x": "70px", "--y": "-110px", "--d": "1.4s", "--s": "10px" },
];

const TWINKLES: SparkStyle[] = [
  { left: "26px", top: "62px", "--d": "0s", "--s": "12px" },
  { left: "232px", top: "50px", "--d": "0.8s", "--s": "14px" },
  { left: "14px", top: "150px", "--d": "1.4s", "--s": "9px" },
  { left: "246px", top: "140px", "--d": "0.4s", "--s": "10px" },
  { left: "132px", top: "14px", "--d": "1.1s", "--s": "11px" },
];

export function GiftBox({ opening }: { opening: boolean }) {
  return (
    <div
      className="gb-stage"
      data-state={opening ? "opening" : "closed"}
      aria-hidden="true"
    >
      <div className="gb-beams" />
      <div className="gb-glow" />
      <div className="gb-shadow" />

      <div className="gb-box">
        <div className="gb-inside" />

        <div className="gb-card">
          <span className="gb-card-logo" />
          <span className="gb-card-line" />
          <span className="gb-card-line gb-card-line--short" />
        </div>

        <div className="gb-body">
          <div className="gb-body-ribbon" />
        </div>

        <div className="gb-lid">
          <div className="gb-lid-top">
            <div className="gb-lid-top-ribbon" />
          </div>
          <div className="gb-lid-front">
            <div className="gb-lid-front-ribbon" />
          </div>
        </div>

        <div className="gb-bow">
          <Bow id="gbbow" tone="gold" />
        </div>

        <div className="gb-tag">For you</div>
      </div>

      {TWINKLES.map((style, i) => (
        <span key={`t${i}`} className="gb-twinkle" style={style} />
      ))}
      {BURST.map((style, i) => (
        <span key={`b${i}`} className="gb-spark" style={style} />
      ))}
    </div>
  );
      }
