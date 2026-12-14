import React from 'react';
import trainHeroImg from '../assets/images/rail_care_train_hero_1792164300650.jpg';
import trainSideImg from '../assets/images/indian_express_train_side_1792164978734.jpg';
import trainMovingImg from '../assets/images/indian_train_moving_asset_1792164949642.jpg';

/**
 * MovingTrainBackground
 * Subtle nocturnal Indian passenger train background gliding across an obsidian black
 * and deep crimson horizon while maintaining crisp WCAG AA contrast for foreground cards.
 */
export const MovingTrainBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* 1. Base Atmosphere: Deep Obsidian & Midnight Blue-Crimson Night Sky */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#07080D] via-[#090B12] to-[#070709]" />

      {/* Subtle Electric Blue Zenith & Crimson Horizon Glow */}
      <div className="absolute inset-x-0 top-0 h-[45vh] opacity-35 bg-gradient-to-b from-[#1D4ED8]/20 via-[#1E3A8A]/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[55vh] opacity-30 bg-gradient-to-t from-[#DC2626]/20 via-[#7F1D1D]/10 to-transparent" />

      {/* Panoramic Railway Landscape Layer */}
      <div className="absolute inset-x-0 bottom-0 h-[480px] sm:h-[540px] opacity-20">
        <img
          src={trainHeroImg}
          onError={(e) => {
            const target = e.currentTarget;
            if (target.src !== '/images/rail_care_train_hero.jpg') {
              target.src = '/images/rail_care_train_hero.jpg';
            }
          }}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom filter blur-[1.5px] brightness-50 contrast-125 grayscale-[30%]"
        />
      </div>

      {/* Continuous Railway Track & Ballast Horizon */}
      <div className="absolute inset-x-0 bottom-12 sm:bottom-16 h-12 flex flex-col justify-end opacity-45">
        <div className="w-full h-px bg-blue-500/25 mb-8" />
        <div className="w-full h-[3px] bg-gradient-to-r from-[#2563EB]/60 via-[#DC2626]/70 to-[#2563EB]/60" />
        <div
          className="w-full h-3 bg-repeat-x opacity-40"
          style={{
            backgroundImage: `repeating-linear-gradient(90deg, #27272F 0, #27272F 6px, transparent 6px, transparent 18px)`,
          }}
        />
        <div className="w-full h-[3px] bg-gradient-to-r from-[#DC2626]/55 via-[#3B82F6]/65 to-[#DC2626]/55" />
        <div className="w-full h-4 bg-gradient-to-b from-zinc-900/40 to-transparent" />
      </div>

      {/* 2. Moving Realistic Indian Passenger Trains (Right to Left Continuous Motion) */}
      <div className="absolute inset-x-0 bottom-8 sm:bottom-12 h-64 sm:h-80 overflow-hidden pointer-events-none">
        <div
          className="absolute bottom-2 sm:bottom-4 will-change-transform animate-train-primary"
          style={{ width: 'min(1400px, 180vw)' }}
        >
          <div className="relative">
            <div className="absolute -bottom-2 inset-x-4 h-4 bg-black/60 blur-sm rounded-full" />
            <img
              src={trainSideImg}
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== '/images/indian_express_train_side.jpg') {
                  target.src = '/images/indian_express_train_side.jpg';
                }
              }}
              alt="Moving Indian passenger train"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-cover rounded-xl opacity-45 brightness-75 contrast-125"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-[#991B1B]/15 to-transparent pointer-events-none rounded-xl" />
          </div>
        </div>

        <div
          className="absolute bottom-2 sm:bottom-4 will-change-transform animate-train-secondary"
          style={{ width: 'min(1400px, 180vw)' }}
        >
          <div className="relative">
            <div className="absolute -bottom-2 inset-x-4 h-4 bg-black/60 blur-sm rounded-full" />
            <img
              src={trainMovingImg}
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== '/images/indian_train_moving_asset.jpg') {
                  target.src = '/images/indian_train_moving_asset.jpg';
                }
              }}
              alt="Indian Railways Express Train"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-cover rounded-xl opacity-40 brightness-75 contrast-125"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-[#991B1B]/15 to-transparent pointer-events-none rounded-xl" />
          </div>
        </div>
      </div>

      {/* 3. Translucent Obsidian Overlay (Guarantees Crisp Contrast & Dark Theme Readability) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#070709]/92 via-[#070709]/84 to-[#070709]/95" />

      {/* Subtle Blue-Crimson Atmospheric Vignette */}
      <div className="absolute inset-0 bg-radial from-transparent via-[#1E3A8A]/5 to-[#7F1D1D]/10 pointer-events-none" />

      <style>{`
        @keyframes trainMoveAcrossScreen {
          0% {
            transform: translate3d(105vw, 0, 0);
          }
          100% {
            transform: translate3d(-110%, 0, 0);
          }
        }

        .animate-train-primary {
          animation: trainMoveAcrossScreen 28s linear infinite;
        }

        .animate-train-secondary {
          animation: trainMoveAcrossScreen 28s linear infinite;
          animation-delay: -14s;
        }
      `}</style>
    </div>
  );
};
