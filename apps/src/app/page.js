import Navbar from "../navbar/navbar";
import Beranda from "./home/beranda";
import Section from "./components/section";
import Section2 from "./components/section2";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-grid-light">
        <Beranda />
        <Section />
        <Section2 />
      </main>
    </>
  );
}
