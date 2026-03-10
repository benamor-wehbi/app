import React from 'react';

export const TunisianEmblem: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <div className={`relative rounded-full shadow-2xl ${className}`} style={{ aspectRatio: '1/1' }}>
      {/* Gold Border Ring with Metallic Gradient */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#FFD700] via-[#FDB931] to-[#9E7D28] p-[6px] shadow-lg ring-1 ring-black/10">
         
         {/* Inner Bevel/Highlight for 3D effect */}
         <div className="absolute inset-[2px] rounded-full border-[1.5px] border-white/40 z-10"></div>
         
         {/* Flag Background - Red */}
         <div className="h-full w-full rounded-full bg-[#E70013] flex items-center justify-center relative overflow-hidden shadow-inner">
            
            {/* White Circle - Centered (approx 50-60% of flag height) */}
            <div className="w-[60%] h-[60%] bg-white rounded-full flex items-center justify-center shadow-sm relative">
                {/* Symbol Container */}
                <div className="w-full h-full relative flex items-center justify-center">
                    <svg viewBox="0 0 100 100" className="w-[80%] h-[80%]">
                        {/* Outer Crescent - Red Circle */}
                        <circle cx="45" cy="50" r="40" fill="#E70013" />
                        {/* Inner Crescent Cutout - White Circle shifted right to form crescent */}
                        <circle cx="55" cy="50" r="32" fill="white" />
                        
                        {/* Star - Red, centered in the crescent opening */}
                        {/* Standard 5-pointed star path centered at 0,0, radius ~1 */}
                        <g transform="translate(58, 50) rotate(-18) scale(18)">
                           <polygon 
                             fill="#E70013" 
                             points="0,-1 0.225,-0.309 0.951,-0.309 0.363,0.118 0.588,0.809 0,0.382 -0.588,0.809 -0.363,0.118 -0.951,-0.309 -0.225,-0.309"
                           />
                        </g>
                    </svg>
                </div>
            </div>
         </div>

         {/* Glossy Reflection Overlay */}
         <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/60 to-transparent opacity-80 pointer-events-none z-20" style={{ clipPath: 'ellipse(100% 50% at 50% 0%)' }}></div>
         
         {/* Bottom Shadow for depth */}
         <div className="absolute inset-0 rounded-full bg-gradient-to-t from-black/20 to-transparent opacity-50 pointer-events-none z-20"></div>
      </div>
    </div>
  );
};

export default TunisianEmblem;
