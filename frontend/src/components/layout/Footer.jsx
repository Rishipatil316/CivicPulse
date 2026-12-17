export default function Footer({onNavigateHome}) {
  return <footer className="border-t border-slate-200 dark:border-slate-800 py-8 text-center">
    <button className="font-bold text-teal-700 dark:text-teal-300 cursor-pointer" onClick={onNavigateHome}>CivicPulse &uarr;</button>
  </footer>
}
