const tiers=[
 {ratio:1.1,pixels:650000},
 {ratio:1.4,pixels:900000},
 {ratio:1.75,pixels:1200000}
]

export function createMobileResolution(){
 let tier=0,lastStart,steady=0,slow=0

 function reset(){lastStart=undefined;steady=slow=0}

 return {
   ratio(width,height,nativeRatio){
     const budget=tiers[tier]
     return Math.min(nativeRatio,budget.ratio,Math.sqrt(budget.pixels/(width*height)))
   },
   reset,
   sample(start,work,canRaise){
     const interval=start-lastStart
     lastStart=start
     // A long pause can be a hidden tab, a dialog or an inactive scene.
     if(!Number.isFinite(interval)||interval>250){steady=slow=0;return}
     const onBudget=interval<=40&&work<=10
     steady=canRaise&&onBudget?steady+1:Math.max(0,steady-3)
     slow=interval>=46||work>=16?slow+1:Math.max(0,slow-1)
     if(slow>=10&&tier>0){tier--;reset()}
     else if(steady>=60&&tier<tiers.length-1){tier++;reset()}
   }
 }
}
