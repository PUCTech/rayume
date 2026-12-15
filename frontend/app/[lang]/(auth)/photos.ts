import type { StaticImageData } from "next/image";
import signupPhoto from "../../../public/auth/manta-signup.jpg";
import loginPhoto from "../../../public/auth/manta-login.jpg";
import kaimPhoto from "../../../public/auth/ray-andre-kaim.jpg";
import brucePhoto from "../../../public/auth/ray-heidi-bruce.jpg";
import feaguePhoto from "../../../public/auth/ray-ty-feague.jpg";

// the ray photos, all Unsplash License, credited on the photo (sources in docs/design/README.md#assets)
export const photos = [
  {
    src: signupPhoto,
    alt: { en: "A manta ray gliding through open blue water, seen from above", "pt-BR": "Uma raia-manta deslizando em mar aberto azul, vista de cima" },
    crop: "object-[45%_50%]",
    by: "Ishan @seefromthesky",
    href: "https://unsplash.com/photos/3rSr37wFxKQ",
  },
  {
    src: loginPhoto,
    alt: { en: "A manta ray with remoras under its wings, gliding through deep blue water", "pt-BR": "Uma raia-manta com rêmoras sob as asas, deslizando em águas azuis profundas" },
    // keeps the raised right wing whole; the left wingtip runs off the edge
    crop: "object-[72%_50%]",
    by: "Swanson Chan",
    href: "https://unsplash.com/photos/yB1k0KaVcXE",
  },
  {
    src: kaimPhoto,
    alt: { en: "A manta ray seen from below, its wing sweeping across dim blue water", "pt-BR": "Uma raia-manta vista de baixo, com a asa cortando a água azul escura" },
    crop: "object-[62%_50%]",
    by: "Andre Kaim",
    href: "https://unsplash.com/photos/Syzn3nfkYE4",
  },
  {
    src: brucePhoto,
    alt: { en: "A spotted eagle ray swimming through clear blue water", "pt-BR": "Uma raia-pintada nadando em água azul e clara" },
    crop: "object-[50%_50%]",
    by: "Heidi Bruce",
    href: "https://unsplash.com/photos/qX_WaCWaIng",
  },
  {
    src: feaguePhoto,
    alt: { en: "A ray swimming towards the camera in turquoise water", "pt-BR": "Uma raia nadando em direção à câmera em água turquesa" },
    crop: "object-[68%_50%]",
    by: "Ty Feague",
    href: "https://unsplash.com/photos/MFDHmnUs7Sc",
  },
];

// phones: a full-width band. Desktop: a landscape photo covering a tall panel is drawn as wide as its aspect
// ratio times the viewport height. Shared with Precache so it warms the exact URLs the banner asks for.
export const photoSizes = (src: StaticImageData) => `(min-width: 1024px) ${Math.ceil((src.width / src.height) * 100)}vh, 100vw`;
