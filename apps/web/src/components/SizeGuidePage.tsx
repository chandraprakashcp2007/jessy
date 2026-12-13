"use client";

import { useState } from "react";
import { Info, Check, ArrowRight } from "lucide-react";
import { Badge, Card, Button, Input, Select } from "@/lib/ui";
import { BRAND } from "@shared/index";

const SIZE_CHARTS: Record<string, Record<string, Record<string, string>>> = {
  Tops: {
    "XS": { chest: "34", waist: "28", length: "24" },
    "S": { chest: "36", waist: "30", length: "25" },
    "M": { chest: "38", waist: "32", length: "26" },
    "L": { chest: "40", waist: "34", length: "27" },
    "XL": { chest: "42", waist: "36", length: "28" },
    "XXL": { chest: "44", waist: "38", length: "29" },
  },
  Tracksuit_Tops: {
    "XS": { chest: "36", waist: "30", length: "24" },
    "S": { chest: "38", waist: "32", length: "25" },
    "M": { chest: "40", waist: "34", length: "26" },
    "L": { chest: "42", waist: "36", length: "27" },
    "XL": { chest: "44", waist: "38", length: "28" },
    "XXL": { chest: "46", waist: "40", length: "29" },
  },
  Shorts: {
    "XS": { waist: "28", inseam: "6" },
    "S": { waist: "30", inseam: "7" },
    "M": { waist: "32", inseam: "7.5" },
    "L": { waist: "34", inseam: "8" },
    "XL": { waist: "36", inseam: "8" },
    "XXL": { waist: "38", inseam: "8.5" },
  },
  Tracksuit_Bottoms: {
    "XS": { waist: "30", inseam: "28" },
    "S": { waist: "32", inseam: "29" },
    "M": { waist: "34", inseam: "30" },
    "L": { waist: "36", inseam: "31" },
    "XL": { waist: "38", inseam: "32" },
    "XXL": { waist: "40", inseam: "33" },
  },
  Accessories: {
    "One Size": { head: "Free size", hand: "One size" },
    "Small": { head: "54–56 cm", hand: "15–17 cm" },
    "Medium": { head: "56–58 cm", hand: "17–19 cm" },
    "Large": { head: "58–60 cm", hand: "19–21 cm" },
  },
};

const SIZE_INFO = [
  { icon: Info, title: "How to measure", description: "Use a soft measuring tape. Keep it snug but not tight, and measure over lightweight clothing where the guide suggests." },
  { icon: Info, title: "Between sizes?", description: "If you are between two sizes, size up for a looser fit or size down for a closer fit. For custom orders, share your exact measurements." },
  { icon: Info, title: "Custom fit", description: "For tailored or custom-fit items, share chest, waist, and height measurements so the product can be made to your requirements." },
];

export function SizeGuidePage() {
  const [category, setCategory] = useState("Tops");

  const chart = SIZE_CHARTS[category] ?? SIZE_CHARTS.Tops;
  const sizes = Object.keys(chart);
  const firstRow = sizes[0];
  const measureColumns = Object.keys(chart[firstRow ?? "M"]).filter((col) => col !== "inseam" || col === "inseam");

  const unitLabel = (col: string) => {
    if (col === "chest" || col === "waist" || col === "length") return 'inches';
    if (col === "inseam") return 'inches';
    if (col === "head" || col === "hand") return 'cm';
    return "";
  };

  return (
    <main className="pt-20 pb-16 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mt-6 max-w-3xl">
          <Badge variant="lime">Size Guide</Badge>
          <h1 className="mt-3 text-3xl font-bold text-navy">Size guide</h1>
          <p className="mt-2 text-steel text-balance">
            Find the right size using our charts. Measurements are in inches unless noted otherwise.
            If you are unsure, contact us or choose a custom-fit option where available.
          </p>
        </div>

        {/* Category picker */}
        <div className="mt-6">
          <div className="flex flex-wrap gap-2">
            {Object.keys(SIZE_CHARTS).map((cat) => (
              <Button
                key={cat}
                variant={category === cat ? "navy" : "secondary"}
                size="sm"
                onClick={() => setCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        {/* Size table */}
        <div className="mt-6">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-grey/20 bg-grey/5">
                    <th className="py-3 px-4 font-semibold text-navy">Size</th>
                    {measureColumns.map((col) => (
                      <th key={col} className="py-3 px-4 font-semibold text-navy capitalize">
                        {col === "chest" ? "Chest" : col === "waist" ? "Waist" : col === "length" ? "Length" : col === "inseam" ? "Inseam" : col === "head" ? "Head" : col === "hand" ? "Hand" : col}
                        <span className="block text-[10px] font-normal text-steel">{unitLabel(col)}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizes.map((size) => (
                    <tr key={size} className={`border-b border-grey/10 text-sm ${size === "M" ? "bg-navy/5" : ""}`}>
                      <td className="py-3 px-4 font-semibold text-navy">{size}</td>
                      {measureColumns.map((col) => (
                        <td key={col} className="py-3 px-4 text-charcoal">
                          {chart[size]?.[col] ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Measurement guide */}
        <div className="mt-8 grid sm:grid-cols-2 gap-4">
          <Card className="p-5">
            <h2 className="text-base font-semibold text-navy mb-3">How to measure</h2>
            <div className="space-y-3 text-sm text-steel">
              <div className="flex items-start gap-2">
                <span className="text-navy font-medium shrink-0">Chest:</span>
                <span>Measure around the fullest part of your chest, keeping the tape level.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-navy font-medium shrink-0">Waist:</span>
                <span>Measure around your natural waistline, usually near the navel.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-navy font-medium shrink-0">Length:</span>
                <span>Measure from the top of the shoulder or hip to the desired hem, depending on the product.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-navy font-medium shrink-0">Inseam:</span>
                <span>Measure from the top of the inner leg down to the desired hem.</span>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="text-base font-semibold text-navy mb-3">Fit tips</h2>
            <div className="space-y-3 text-sm text-steel">
              <div className="flex items-start gap-2">
                <Check size={14} className="text-lime shrink-0 mt-0.5" />
                <span>Check the fit description on each product — regular, slim, or tailored.</span>
              </div>
              <div className="flex items-start gap-2">
                <Check size={14} className="text-lime shrink-0 mt-0.5" />
                <span>Size charts can vary by product family, so check the chart for the item you want.</span>
              </div>
              <div className="flex items-start gap-2">
                <Check size={14} className="text-lime shrink-0 mt-0.5" />
                <span>For team orders, collect chest and waist measurements from each player.</span>
              </div>
              <div className="flex items-start gap-2">
                <Check size={14} className="text-lime shrink-0 mt-0.5" />
                <span>If in doubt, contact us and we will help you choose.</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Size info cards */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-navy mb-4">Need help?</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {SIZE_INFO.map((info) => (
              <Card key={info.title} className="p-4">
                <div className="flex items-start gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy/5 text-navy">
                    <info.icon size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-navy">{info.title}</p>
                    <p className="mt-1 text-xs text-steel leading-relaxed">{info.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-8 border-t border-grey/20 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-steel">Not sure about your size?</p>
              <p className="text-sm text-navy font-medium">Contact us for help or a custom-fit recommendation.</p>
            </div>
            <Button variant="primary" rightIcon={<ArrowRight size={16} />} asChild>
              <a href="/contact">Contact us</a>
            </Button>
          </div>
        </div>
      </div>

      {/* Footer snippet */}
      <footer className="bg-navy text-white border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/60">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg text-sm" style={{ backgroundColor: BRAND.navy }}>
                S
              </span>
              <span className="font-extrabold tracking-tight">Spized India</span>
            </div>
            <p>© {new Date().getFullYear()} Spized India. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
