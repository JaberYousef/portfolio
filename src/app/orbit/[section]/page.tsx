import Console from "../Console";
export const dynamicParams = false;
export function generateStaticParams() {
  return ["mission","tutorial","architecture","experiments","engineering","fleet","signals"].map(section=>({section}));
}
export const metadata = { title: "ORBIT · Fleet Watch" };
export default async function Page({params}:{params:Promise<{section:string}>}) {
  return <Console section={(await params).section} />;
}
