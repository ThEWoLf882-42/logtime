// Sized in rem so icons scale with the interface on large displays.
const remBox = (size: number) => ({
  width: `${size / 16}rem`,
  height: `${size / 16}rem`,
})

type IconName = 'palette' | 'check' | 'close' | 'previous' | 'next' | 'refresh'

export default function Icon({
  name,
  size = 20,
}: {
  name: IconName
  size?: number
}) {
  const paths = {
    palette: (
      <>
        <path d="M12 3a9 9 0 0 0 0 18h1a2 2 0 0 0 1.4-3.4 1.6 1.6 0 0 1 1.1-2.6H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9Z" />
        <circle cx="7.5" cy="11" r=".8" />
        <circle cx="11" cy="7.5" r=".8" />
        <circle cx="16" cy="8.5" r=".8" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    previous: <path d="m14.5 6-6 6 6 6" />,
    next: <path d="m9.5 6 6 6-6 6" />,
    refresh: <path d="M19 12a7 7 0 1 1-2.05-4.95M19 4.5V8h-3.5" />,
  }
  return (
    <svg
      style={remBox(size)}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
