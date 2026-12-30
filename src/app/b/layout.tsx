import { Spline_Sans_Mono } from "next/font/google";

const splineSansMono = Spline_Sans_Mono({ variable: "--font-spline-sans-mono", subsets: ["latin"] });

/** The amounts' font loads here, where there are amounts, and not on the home page. */
export default function BillLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className={splineSansMono.variable}>{children}</div>;
}
