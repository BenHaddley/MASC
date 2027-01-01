// Independent transfer problems are separate from the two practice questions per lesson.
export const assessments = [
  [
    'f3',
    'A survey leg ends 90 m east and 120 m north of launch. At a constant 2.5 m/s over ground, how many seconds does the direct leg take?',
    '60',
    'Square and add the offsets, then take the square root. The diagonal is 150 m. Dividing by 2.5 m/s gives 60 s. Adding the two distances instead would describe a dog-leg.',
  ],
  [
    'l2',
    'The program is invoked as ./route 12 18 30. It iterates from i = 1 while i < argc and uses 1.5 m/s. What total number of seconds is printed?',
    '40',
    'There are four arguments including the invocation. Three distances sum to 60 m. The loop visits indices 1, 2 and 3 exactly once. Dividing by 1.5 gives 40 s.',
  ],
  [
    'b6',
    'A relay shows 14 at mission time 8 s and 74 at time 20 s. How many new posts per second did this relay count on average?',
    '5',
    'The values are cumulative. Subtract both the readings and the times. Sixty new postings in 12 seconds give five per second.',
  ],
  [
    'l6',
    'East has survey utility 80 and return utility 10. West has survey utility 30 and return utility 50. With survey weight 2, what return weight makes the totals tie?',
    '2.5',
    'East starts 100 points ahead on weighted survey utility. Each unit of return weight removes 40 points of that advantage. A tie occurs at 100 divided by 40.',
  ],
  [
    'replan',
    'The site is at (120,80). Fixes are (114,72) and (130,84). What is the smallest acceptance radius in metres that would count a visit using an inclusive test?',
    '10',
    'The first separation is the square root of 36 plus 64. The second is the square root of 100 plus 16. Take the smaller separation and include equality.',
  ],
  [
    'l10',
    'A rectangular search uses a 20 m full swath and 25 percent overlap. Centres are placed half a spacing from the first boundary. How many parallel passes cover 150 m of width?',
    '10',
    'Usable spacing is 20 times 0.75 or 15 m. Ten centres from 7.5 to 142.5 m cover both outer edges. Include turns separately in the time budget.',
  ],
  [
    'goby',
    'Three vehicles share equal slots. Each sends 48 bytes at 384 bit/s over 2,250 m of water at 1,500 m/s. Each slot includes a 0.25 s guard. Give the conservative frame duration in seconds.',
    '8.25',
    'The 384 bits take 1 s and propagation takes 1.5 s. Guard time brings each slot to 2.75 s. There are three slots per frame.',
  ],
  [
    'queue',
    'Five requests arrive at 10, 20, 35, 40 and 110 s. A single classifier takes 30 s for each request in order. How many finish by 125 s?',
    '3',
    'The first four would finish at 40, 70, 100 and 130 s. The first three qualify. The fifth arrival is too late even if the fourth is skipped.',
  ],
  [
    'adapt',
    'The probe reads 14°C at 66 m north and 19°C at 96 m north on one uninterrupted leg. Estimate the 16°C crossing in metres north.',
    '78',
    'The rise reaches 2 of the 5 degrees at the midpoint temperature of interest. Two fifths of 30 m is 12 m. Add this to 66 m.',
  ],
  [
    'l25',
    'A completed field trial takes 800 s with parameter RMS error 1.25. With the historical rule and a 500 s free window, what is the numerical score?',
    '50',
    'The time factor is 800 divided by 500 or 1.6. Multiply it by 1.25 and divide 100 by the product. A separate review of recovery and sample quality is still required.',
  ],
]
