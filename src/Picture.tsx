import images from "virtual:illustrations";
export function PictureAsset({
  src,
  size = 100,
}: {
  src: string;
  size?: number;
}) {
  return (
    <img
      src={images[src] ?? src}
      width={size}
      height={size}
      alt=""
      decoding="async"
    />
  );
}
