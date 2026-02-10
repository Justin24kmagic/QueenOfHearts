'use client';

import { useRef } from 'react';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { ArcherIcon, ArrowIcon, TargetIcon, HeartIcon } from '@/components/icons';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import { useArrowOfLoveGame } from '@/hooks/useArrowOfLoveGame';

const WelcomeDialog = ({ onClose }: { onClose: () => void }) => {
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-card text-card-foreground rounded-xl shadow-2xl max-w-2xl w-full max-h-[80svh] flex flex-col">
        <div className="p-6 border-b relative">
          <h2 className="text-4xl font-bold text-center text-primary animate-flicker">
            Welcome to Queen of Hearts!
          </h2>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2"
            onClick={onClose}
          >
            <X className="w-6 h-6" />
          </Button>
        </div>
        <div className="p-6 overflow-y-auto">
          <h3 className="text-2xl font-bold mb-4">Game Rules</h3>
          <div className="space-y-4 text-muted-foreground">
            <p>Your goal is to hit the heart with your arrow of love.</p>
            <ol className="list-decimal list-inside space-y-2">
              <li>
                <strong>Aim carefully:</strong> Use the 'Angle' and 'Power' sliders to adjust your shot's trajectory.
              </li>
              <li>
                <strong>Limited Arrows:</strong> You only have a few shots per level. Make them count!
              </li>
              <li>
                <strong>Increasing Difficulty:</strong> Each level presents a new challenge. The target will move and even try to trick you.
              </li>
              <li>
                <strong>Make Love Win!:</strong> Complete all three levels to prove your devotion!
              </li>
            </ol>
            <p className="font-bold text-center pt-4">Good luck, my archer!</p>
          </div>
        </div>
      </div>
    </div>
  );
};


export default function ArrowOfLoveGame() {
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const {
    isClient,
    angle,
    setAngle,
    power,
    setPower,
    arrowsLeft,
    arrowState,
    gameState,
    setGameState,
    dimensions,
    archerPos,
    targetPos,
    targetIsVisible,
    dialogContent,
    launchArrow,
    handleDialogAction,
  } = useArrowOfLoveGame(gameAreaRef);

  if (!isClient) {
    return (
       <main className="relative w-full h-full bg-background overflow-hidden font-body flex flex-col items-center justify-center p-4">
        <div className="relative w-full max-w-5xl aspect-[16/9] rounded-lg shadow-2xl overflow-hidden border-4 border-white/50">
           <div className="absolute inset-0 bg-gradient-to-b from-blue-300 to-blue-400 flex items-center justify-center text-white font-bold text-2xl">
            Loading Game...
          </div>
        </div>
        <div className="w-full max-w-5xl mt-4 p-4 bg-white/30 dark:bg-black/30 rounded-lg shadow-lg backdrop-blur-sm border border-white/20" />
      </main>
    );
  }
  
  const arrowSize = Math.min(dimensions.width * 0.08, 64);
  const archerSize = Math.min(dimensions.width * 0.1, 80);
  const targetSize = Math.min(dimensions.width * 0.1, 80);

  return (
    <main className="relative w-full h-full bg-background overflow-hidden font-body flex flex-col items-center justify-center p-4">
      {gameState === 'welcome' && (
        <WelcomeDialog onClose={() => setGameState('ready')} />
      )}

      <div
        ref={gameAreaRef}
        className="relative w-full max-w-5xl aspect-[16/9] rounded-lg shadow-2xl overflow-hidden border-4 border-white/50"
      >
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-blue-300 to-blue-400" />
          <div className="absolute bottom-0 left-0 right-0 h-[15%] bg-gradient-to-t from-green-500 to-green-400" />
          <div className="absolute bottom-[14%] left-0 right-0 h-[5%] bg-green-600/20 rounded-t-full" />
          
          <div className="absolute top-4 right-4 bg-black/40 text-white p-2 px-4 rounded-lg text-lg font-bold shadow-lg">
            Arrows: {arrowsLeft}
          </div>
          
          <ArcherIcon
            className="text-primary absolute transition-transform duration-200"
            style={{ 
              width: `${archerSize}px`,
              height: 'auto',
              left: `${archerPos.x - archerSize / 2}px`, 
              top: `${archerPos.y - archerSize / 2}px`,
              transform: `rotate(${-angle}deg)`,
              transformOrigin: '50% 50%',
            }}
          />

          {(gameState === 'firing' || gameState === 'hit') && (
            <ArrowIcon
              className={cn("absolute text-yellow-900/80")}
              style={{
                width: `${arrowSize}px`,
                height: 'auto',
                left: `${arrowState.x}px`,
                top: `${arrowState.y}px`,
                transform: `translate(-50%, -50%) rotate(${arrowState.rotation}deg)`,
                transformOrigin: '50% 50%',
              }}
            />
          )}

          {targetIsVisible && <TargetIcon
            className="absolute"
            style={{
              width: `${targetSize}px`,
              height: 'auto',
              left: `${targetPos.x - targetSize / 2}px`,
              top: `${targetPos.y - targetSize / 2}px`,
            }}
          />}
        </>
      </div>

      <div className="w-full max-w-5xl mt-4 p-4 bg-white/30 dark:bg-black/30 rounded-lg shadow-lg backdrop-blur-sm border border-white/20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-2">
            <label htmlFor="angle" className="font-bold text-foreground/80 flex justify-between">Angle <span className="text-primary font-sans">{angle}°</span></label>
            <Slider id="angle" value={[angle]} onValueChange={([val]) => setAngle(val)} min={10} max={80} step={1} disabled={gameState === 'firing'} />
          </div>
          <div className="space-y-2">
            <label htmlFor="power" className="font-bold text-foreground/80 flex justify-between">Power <span className="text-primary font-sans">{power}%</span></label>
            <Slider id="power" value={[power]} onValueChange={([val]) => setPower(val)} min={10} max={100} step={1} disabled={gameState === 'firing'} />
          </div>
          <Button onClick={launchArrow} disabled={gameState !== 'ready'} size="lg" className="w-full h-14 text-2xl font-bold tracking-wider">
            {gameState === 'firing' ? 'Flying...' : 'LAUNCH'}
            <HeartIcon className={cn("ml-2 transition-all", gameState === 'firing' ? "animate-ping" : "")} />
          </Button>
        </div>
      </div>

      <AlertDialog open={gameState === 'hit' || gameState === 'game_over'}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-3xl font-bold text-secondary-foreground flex justify-center items-center gap-2">
               {gameState !== 'game_over' && <HeartIcon className="text-primary w-8 h-8" />}
               {dialogContent.title}
               {gameState !== 'game_over' && <HeartIcon className="text-primary w-8 h-8" />}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-xl py-6 !text-foreground font-semibold">
              {dialogContent.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={handleDialogAction} className="w-full text-lg h-12">{dialogContent.buttonText}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
