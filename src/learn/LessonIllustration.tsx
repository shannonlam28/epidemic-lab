const nodes = [
  [36, 38], [69, 32], [104, 42], [140, 30], [175, 43], [205, 34],
  [42, 76], [76, 69], [112, 78], [145, 65], [176, 78], [207, 72],
  [31, 106], [66, 101], [101, 112], [136, 103], [170, 107], [202, 112],
]

export function LessonIllustration({ id }: { id: string }) {
  return (
    <svg className="lesson-illustration" viewBox="0 0 240 144" aria-hidden="true" fill="none"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {id === 'flatten' && <>
        <path className="illustration-axis" d="M28 23v97h185" />
        <path className="illustration-red" d="M35 113c29 0 32-83 62-83s35 80 68 80h41" />
        <path className="illustration-green" strokeDasharray="5 4" d="M35 113c37 0 66-39 101-39s47 32 70 36" />
        <path className="illustration-axis" strokeDasharray="2 4" d="M97 31v88m39-45v45" />
      </>}
      {id === 'immunity' && <>
        <path className="illustration-axis" d="M36 38l33-6 35 10 36-12 35 13 30-9M42 76l34-7 36 9 33-13 31 13 31-6M31 106l35-5 35 11 35-9 34 4 32 5M69 32l7 37-10 32m74-71 5 35-9 38m69-69 2 38-5 40" />
        {nodes.map(([x, y], index) => <g key={x + ',' + y}>
          {[2, 6, 7, 8, 10, 13, 15, 17].includes(index) && <circle className="illustration-green" cx={x} cy={y} r="9" />}
          <circle className={index === 0 ? 'illustration-red-fill' : 'illustration-blue-fill'} cx={x} cy={y} r="4" />
        </g>)}
      </>}
      {id === 'timing' && <>
        <path className="illustration-axis" d="M31 49h178m-178 46h178m-168 18v8m42-8v8m42-8v8m42-8v8m42-8v8" />
        <path className="illustration-red" strokeWidth="5" d="M41 49h126M41 95h42" />
        <path className="illustration-green" strokeDasharray="4 4" d="M167 49h32M83 95h116" />
        <path className="illustration-green" d="M158 40h18v18h-18zM74 86h18v18H74z" />
      </>}
      {id === 'crowding' && <>
        <path className="illustration-axis" d="M21 30h88v84H21zM131 30h88v84h-88z" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((n) =>
          <circle key={n} className={n === 5 || n === 8 || n === 15 ? 'illustration-red-fill' : 'illustration-blue-fill'}
            cx={(n < 6 ? 39 : 145) + (n < 6 ? n % 3 * 25 : (n - 6) % 4 * 18)}
            cy={n < 6 ? 54 + Math.floor(n / 3) * 31 : 46 + Math.floor((n - 6) / 4) * 24} r="3.5" />)}
      </>}
      {id === 'chance' && <>
        <path className="illustration-axis" d="M27 25v93h187" />
        <path className="illustration-green" d="M34 112c27-3 30-37 54-44 39-12 36 38 115 43" />
        <path className="illustration-blue" d="M34 112c34 0 45-57 80-64 37-7 25 49 89 63" />
        <path className="illustration-red" d="M34 112c21-2 27-20 42-20 30 0 61 20 127 20" />
        <path className="illustration-green" strokeDasharray="4 4" d="M34 112c34-5 34-21 64-22 33-2 20 17 105 22" />
      </>}
      {id === 'layers' && <>
        <path className="illustration-axis" d="M79 28v88m81-88v88" strokeDasharray="3 5" />
        <path className="illustration-blue" d="M29 40l50 12m-50 9 50 3 81-5m-131 23 50-5m-50 25 50-13 81-7 50-8" />
        <path className="illustration-green" d="M72 45v52m81-46v40" strokeWidth="6" />
        {[40, 61, 82, 102].map((y) => <circle key={y} className="illustration-blue-fill" cx="29" cy={y} r="4" />)}
        <circle className="illustration-green-fill" cx="210" cy="74" r="5" />
      </>}
    </svg>
  )
}
