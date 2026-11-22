import { CICT_LOGO, STI_WNU_LOGO } from "../../assets/logos";

export default function STILogo({ size = 40, variant = "sti" }) {
  const isCict = variant === "cict";
  const src = isCict ? CICT_LOGO : STI_WNU_LOGO;
  const alt = isCict
    ? "College of Information and Communications Technology Logo"
    : "STI West Negros University Logo";
  const width = isCict ? size : Math.round(size * 2.8);
  const height = size;

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      style={{
        height: size,
        width: width,
        aspectRatio: isCict ? "1 / 1" : "14 / 5",
        objectFit: "contain",
        borderRadius: isCict ? "50%" : 4,
        display: "inline-block",
      }}
    />
  );
}
