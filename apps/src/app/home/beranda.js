import Image from "next/image";
const items = [
  "Jual-beli lewat WhatsApp",
  "Instagram",
  "Facebook Marketplace",
  "Elektronik bekas",
  "Thrift & fashion",
  "Barang hobi",
]

const repeatedItems = [...items, ...items];

export default function Beranda() {
  return (
    <section className="">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#DCF4E8] text-[#064E3B] text-xs sm:text-sm font-medium mb-6"> 
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#0A2218] leading-[1.12] mb-6"
              style={{ fontFamily: "var(--font-plus-jakarta)" }}
            >
              <span className="block">Deal di WhatsApp,</span>
              <span className="inline-block bg-[#F5B942] px-4 py-1 mt-2 rounded-2xl">
                uang tetap aman.
              </span>
            </h1>

            <p className="text-[#3D5248] text-base sm:text-lg leading-relaxed max-w-xl mb-8">
              Unggah tangkapan layar chat dan foto barang. Asisten BeRekber
              membaca kesepakatannya, memeriksa risiko penipuan, lalu menahan
              dana sampai barang kamu terima sesuai janji.
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-8">
              <a
                href="#"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#009A5E] text-white text-sm sm:text-[15px] font-semibold hover:bg-[#00824F] transition"
              >
                <span>Mulai transaksi aman</span>
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </a>
              <a
                href="#cara-kerja"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-[#0A2218] text-[#0A2218] text-sm sm:text-[15px] font-semibold hover:bg-[#0A2218]/5 transition"
              >
                Lihat cara kerja
              </a>
            </div>

            <ul className="space-y-3 text-sm sm:text-[15px] text-[#1A2E25]">
              <li className="flex items-start gap-2.5">
                <svg
                  className="w-5 h-5 text-[#009A5E] shrink-0 mt-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <span>
                  Dana ditahan di rekening virtual, bukan dikirim langsung ke penjual
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <svg
                  className="w-5 h-5 text-[#009A5E] shrink-0 mt-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                <span>
                  Rekening, nomor HP, dan foto barang dicek sebelum kamu bayar
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <svg
                  className="w-5 h-5 text-[#009A5E] shrink-0 mt-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                <span>
                  Dana baru cair setelah kamu menekan Konfirmasi Barang Sesuai
                </span>
              </li>
            </ul>
          </div>

          <div className="flex justify-center lg:justify-end">
            <Image
              src="/komponen/hero3.svg"
              alt="Ilustrasi BeRekber"
              width={560}
              height={560}
              className="w-full max-w-[560px] h-auto"
            />
          </div>
        </div>
      </div>
      <div className="overflow-hidden bg-[#00285C] py-4">
        <div className="animate-marquee-right flex w-max items-center">
          {repeatedItems.map((item, index) => (
            <div key={index} className="flex shrink-0 items-center gap-7 pr-7">
              <span className="whitespace-nowrap text-sm font-semibold tracking-wide text-[#F4F1EA]">
                {item}
              </span>
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#F5A623]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
  
}