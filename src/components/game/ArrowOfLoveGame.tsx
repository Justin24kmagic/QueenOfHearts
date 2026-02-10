'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import * as Tone from 'tone';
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

const GRAVITY = 0.15;

const levels = {
  1: { arrows: 5, targetBehavior: 'static' as const },
  2: { arrows: 4, targetBehavior: 'moving' as const },
  3: { arrows: 3, targetBehavior: 'disappearing' as const },
};

type Level = keyof typeof levels;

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
                <strong>Win my heart:</strong> Complete all three levels to prove your devotion!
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
  const [isClient, setIsClient] = useState(false);
  const [angle, setAngle] = useState(45);
  const [power, setPower] = useState(50);
  const [level, setLevel] = useState<Level>(1);
  const [arrowsLeft, setArrowsLeft] = useState(levels[1].arrows);
  const [arrowState, setArrowState] = useState({ x: 0, y: 0, vx: 0, vy: 0, rotation: 0 });
  const [gameState, setGameState] = useState<'welcome' | 'ready' | 'firing' | 'hit' | 'game_over'>('welcome');
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [archerPos, setArcherPos] = useState({ x: 0, y: 0 });
  const [targetPos, setTargetPos] = useState({ x: 0, y: 0 });
  const [targetIsVisible, setTargetIsVisible] = useState(true);
  const [dialogContent, setDialogContent] = useState({ title: '', description: '', buttonText: '' });


  const gameAreaRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number>();
  const synth = useRef<Tone.Synth | null>(null);
  const baseTargetY = useRef(0);

  const setupPositions = useCallback(() => {
    if (gameAreaRef.current) {
      const { width, height } = gameAreaRef.current.getBoundingClientRect();
      setDimensions({ width, height });
      
      const groundHeight = height * 0.15;
      const archerSize = Math.min(width * 0.1, 80);
      const archerX = width * 0.1;
      const archerY = height - groundHeight - archerSize / 2;
      setArcherPos({ x: archerX, y: archerY });

      const targetSize = Math.min(width * 0.1, 80);
      const targetX = width * 0.85;
      const targetY = height - groundHeight - targetSize / 2;
      setTargetPos({ x: targetX, y: targetY });
      baseTargetY.current = targetY;
      
      setArrowState({ x: archerX, y: archerY - 5, vx: 0, vy: 0, rotation: 0 });
    }
  }, []);

  const resetArrow = useCallback(() => {
    setGameState('ready');
    setAngle(45);
    setPower(50);
    setArrowState(prev => ({ ...prev, x: archerPos.x, y: archerPos.y - 5, vx: 0, vy: 0, rotation: 0 }));
  }, [archerPos]);
  
  useEffect(() => {
    setIsClient(true);
    synth.current = new Tone.Synth().toDestination();
    
    const handleResize = () => setupPositions();
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [setupPositions]);
  
  useEffect(() => {
    if(isClient) {
      setupPositions();
    }
  }, [isClient, setupPositions]);

  // Level setup
  useEffect(() => {
    if (!isClient) return;
    setArrowsLeft(levels[level].arrows);
    resetArrow();
  }, [level, isClient, resetArrow]);
  
  // Target Movement (Level 2 & 3)
  useEffect(() => {
    if (!isClient || levels[level].targetBehavior === 'static' || gameState === 'welcome' || !gameAreaRef.current) return;

    let animId: number;
    const moveTarget = () => {
        const newY = baseTargetY.current + Math.sin(Date.now() / 800) * (dimensions.height * 0.1);
        setTargetPos(prev => ({ ...prev, y: newY }));
        animId = requestAnimationFrame(moveTarget);
    };
    
    if (gameState === 'ready' || gameState === 'firing') {
      animId = requestAnimationFrame(moveTarget);
    }

    return () => {
      if(animId) cancelAnimationFrame(animId)
    };
  }, [isClient, level, dimensions.height, gameState]);

  // Target Visibility (Level 3)
  useEffect(() => {
    if (!isClient || levels[level].targetBehavior !== 'disappearing' || gameState === 'welcome') {
        setTargetIsVisible(true);
        return;
    }
    
    let visibilityInterval: NodeJS.Timeout;
    if (gameState === 'ready' || gameState === 'firing') {
      visibilityInterval = setInterval(() => {
          setTargetIsVisible(prev => !prev);
      }, 500);
    } else {
       setTargetIsVisible(true);
    }

    return () => clearInterval(visibilityInterval);
  }, [isClient, level, gameState]);


  const playWinSound = useCallback(() => {
    if (!synth.current) return;
    if (Tone.context.state !== 'running') Tone.start();
    const now = Tone.now();
    ["C5", "E5", "G5", "C6"].forEach((note, i) => {
      synth.current?.triggerAttackRelease(note, "16n", now + i * 0.15);
    });
  }, []);

  const handleWin = useCallback(() => {
    playWinSound();
    if (level < 3) {
        setDialogContent({
            title: `Level ${level} Complete!`,
            description: `On to the next challenge!`,
            buttonText: 'Next Level'
        });
        setGameState('hit');
    } else {
        setDialogContent({
            title: 'You Won My Heart!',
            description: 'happy valentines bebe samsam ko, I love you!',
            buttonText: 'Play Again?'
        });
        setGameState('hit');
    }
  }, [level, playWinSound]);

  const launchArrow = () => {
    if (gameState !== 'ready' || arrowsLeft <= 0) return;
    if (Tone.context.state !== 'running') Tone.start();
    
    setArrowsLeft(prev => prev - 1);
    setGameState('firing');
    
    const rad = -angle * (Math.PI / 180);
    const initialVelocity = (power / 100) * 20 * (dimensions.width / 800);

    setArrowState({
      x: archerPos.x,
      y: archerPos.y - 5,
      vx: initialVelocity * Math.cos(rad),
      vy: initialVelocity * Math.sin(rad),
      rotation: -angle,
    });
  };
  
  useEffect(() => {
    if (gameState !== 'firing') return;

    let currentArrowState = arrowState;

    const gameLoop = () => {
      currentArrowState = {
        ...currentArrowState,
        x: currentArrowState.x + currentArrowState.vx,
        y: currentArrowState.y + currentArrowState.vy,
        vy: currentArrowState.vy + GRAVITY,
        rotation: (Math.atan2(currentArrowState.vy, currentArrowState.vx) * 180) / Math.PI,
      };
      setArrowState(currentArrowState);

      const arrowLength = Math.min(dimensions.width * 0.08, 64);
      const rotationRad = currentArrowState.rotation * Math.PI / 180;
      const arrowTipX = currentArrowState.x + (arrowLength * 0.9) * Math.cos(rotationRad);
      const arrowTipY = currentArrowState.y + (arrowLength * 0.9) * Math.sin(rotationRad);
      
      setTargetPos(currentTargetPos => {
        const dist = Math.sqrt(Math.pow(arrowTipX - currentTargetPos.x, 2) + Math.pow(arrowTipY - currentTargetPos.y, 2));
        
        const hitCondition = levels[level].targetBehavior !== 'disappearing' || targetIsVisible;
        if (dist < dimensions.width * 0.035 && hitCondition) {
          handleWin();
          return currentTargetPos;
        }

        if (currentArrowState.y > dimensions.height || currentArrowState.x > dimensions.width || currentArrowState.x < 0) {
          if (arrowsLeft > 1) {
            resetArrow();
          } else {
            setGameState('game_over');
            setDialogContent({
              title: 'Game Over',
              description: "You've run out of arrows!",
              buttonText: 'Try Again'
            });
          }
          return currentTargetPos;
        }

        animationFrameId.current = requestAnimationFrame(gameLoop);
        return currentTargetPos;
      });
    };

    animationFrameId.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [gameState, arrowState, dimensions, handleWin, resetArrow, level, targetIsVisible, arrowsLeft]);


  const handleDialogAction = () => {
    if (gameState === 'hit') {
        const nextLevel = (level + 1) as Level;
        if (level < 3) {
            setLevel(nextLevel);
        } else {
            setLevel(1);
        }
    } else if (gameState === 'game_over') {
        setLevel(1); // Reset to level 1
    }
    // No need to set game state here, useEffect on level change handles it
  };
  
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
