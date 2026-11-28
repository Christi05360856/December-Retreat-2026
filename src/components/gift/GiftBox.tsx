export function GiftBox({ open }: { open: boolean }) {
  return (
    <div
      data-open={open ? "true" : "false"}
      className="gift-stage relative mx-auto h-64 w-64"
      aria-hidden="true"
    >
      <div className="gift-glow pointer-events-none absolute inset-0 rounded-full" />

      <div
        className={`absolute inset-x-0 bottom-4 h-48 ${open ? "" : "gift-float"}`}
      >
        <div className="absolute bottom-0 left-6 right-6 h-28 overflow-hidden rounded-b-2xl bg-gradient-to-b from-burgundy-600 to-burgundy-800 shadow-2xl">
          <div className="absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
          <div className="absolute inset-x-0 top-0 h-2 bg-black/15" />
        </div>

        <div className="gift-lid absolute bottom-[6.75rem] left-3 right-3 h-12 rounded-xl bg-gradient-to-b from-burgundy-600 to-burgundy-700 shadow-lg">
          <div className="absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
          <div className="absolute -top-8 left-1/2 h-10 w-24 -translate-x-1/2">
            <div className="absolute bottom-0 left-0 h-9 w-11 -rotate-12 rounded-[60%_40%_60%_40%] border-4 border-gold-400 bg-gold-300/20" />
            <div className="absolute bottom-0 right-0 h-9 w-11 rotate-12 rounded-[40%_60%_40%_60%] border-4 border-gold-400 bg-gold-300/20" />
            <div className="absolute bottom-0 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-gold-400 shadow" />
          </div>
        </div>
      </div>
    </div>
  );
}
