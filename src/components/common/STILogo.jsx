import { CICT_LOGO, STI_WNU_LOGO } from "../../assets/logos";

export default function STILogo({ size = 40, variant = "sti" }) {
  const src = variant === "cict" ? CICT_LOGO : STI_WNU_LOGO;
  const alt = variant === "cict" ? "College of Information and Communications Technology" : "STI West Negros University";
  return (
    <img
      src={src}
      alt={alt}
      style={{
        height: size,
        width: "auto",
        objectFit: "contain",
        borderRadius: variant === "cict" ? "50%" : 4,
      }}
    />
  );
}

