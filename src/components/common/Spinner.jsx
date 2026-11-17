export default function Spinner({ dark }) {
  return <span className={"spin" + (dark ? " d" : "")} />;
}

