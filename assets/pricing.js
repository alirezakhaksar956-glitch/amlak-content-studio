window.PropertyPricing = {
  units: {
    toman: 1,
    thousand: 1000,
    million: 1000000,
    billion: 1000000000,
    trillion: 1000000000000
  },
  parse(value) {
    if (value == null) return 0;
    const persian = String(value).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
      .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
      .replace(/[٬,]/g, "");
    const match = persian.match(/[\d]+(?:[.][\d]+)?/);
    return match ? Number(match[0]) : 0;
  },
  detectUnit(value, fallback) {
    const text = String(value || "");
    if (text.includes("تریلیون") || text.includes("هرصد")) return "trillion";
    if (text.includes("میلیارد") || text.includes("milliard")) return "billion";
    if (text.includes("میلیون")) return "million";
    if (text.includes("هزار")) return "thousand";
    if (text.includes("تومان")) return "toman";
    return fallback;
  },
  toToman(value, unit) {
    return this.parse(value) * (this.units[unit] || 1);
  },
  readableToman(value, unit) {
    const toman = this.toToman(value, unit);
    if (!toman) return "۰ تومان";
    if (toman >= 1000000000) return `${new Intl.NumberFormat("fa-IR", {maximumFractionDigits: 2}).format(toman / 1000000000)} میلیارد تومان`;
    if (toman >= 1000000) return `${new Intl.NumberFormat("fa-IR", {maximumFractionDigits: 2}).format(toman / 1000000)} میلیون تومان`;
    if (toman >= 1000) return `${new Intl.NumberFormat("fa-IR", {maximumFractionDigits: 2}).format(toman / 1000)} هزار تومان`;
    return `${new Intl.NumberFormat("fa-IR").format(toman)} تومان`;
  }
};
