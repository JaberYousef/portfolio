import About from "@/components/About";
import Contact from "@/components/Contact";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Life from "@/components/Life";
import Nav from "@/components/Nav";
import Orbit from "@/components/Orbit";
import DraftAnime from "@/components/DraftAnime";
import Work from "@/components/Work";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <Orbit />
        <DraftAnime />
        <Work />
        <About />
        <Experience />
        <Life />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
