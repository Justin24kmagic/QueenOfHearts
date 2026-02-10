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

const GRAVITY = 0.15; // A bit more gravity for a better arc

export default function ArrowOfLoveGame() {
  const [isClient, setIsClient] = useState(false);
  const [angle, setAngle] = useState(45);
  const [power, setPower] = useState(50);
  const [arrowState, setArrowState] = useState({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
  });
  const [gameState, setGameState] = useState<'ready' | 'firing' | 'hit'>('ready');
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [archerPos, setArcherPos] = useState({ x: 0, y: 0 });
  const [targetPos, setTargetPos] = useState({ x: 0, y: 0 });

  const gameAreaRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number>();
  const synth = useRef<Tone.Synth | null>(null);

  const setupPositions = useCallback(() => {
    if (gameAreaRef.current) {
      const { width, height } = gameAreaRef.current.getBoundingClientRect();
      setDimensions({ width, height });
      
      const groundHeight = height * 0.15;
      const archerSize = width * 0.1;
      const archerX = width * 0.1;
      const archerY = height - groundHeight - archerSize / 2;
      setArcherPos({ x: archerX, y: archerY });

      const targetSize = width * 0.1;
      setTargetPos({ x: width * 0.85, y: height - groundHeight - targetSize / 2 });
      
      if (gameState === 'ready') {
        setArrowState(prev => ({ ...prev, x: archerX, y: archerY }));
      }
    }
  }, [gameState]);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient) return;
    
    setupPositions();
    window.addEventListener('resize', setupPositions);

    if (typeof window !== 'undefined') {
      synth.current = new Tone.Synth().toDestination();
    }
    
    return () => {
      window.removeEventListener('resize', setupPositions);
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [isClient, setupPositions]);

  const playWinSound = useCallback(() => {
    if (!synth.current) return;
    if (Tone.context.state !== 'running') {
      Tone.start();
    }
    const now = Tone.now();
    const notes = ["C5", "E5", "G5", "C6"];
    notes.forEach((note, i) => {
      synth.current?.triggerAttackRelease(note, "16n", now + i * 0.15);
    });
  }, []);

  const resetGame = useCallback(() => {
    setGameState('ready');
    setupPositions();
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
  }, [setupPositions]);

  const launchArrow = useCallback(() => {
    if (gameState !== 'ready') return;
    if (Tone.context.state !== 'running') {
      Tone.start();
    }
    setGameState('firing');
    const rad = -angle * (Math.PI / 180);
    const initialVelocity = (power / 100) * 20 * (dimensions.width / 800);

    setArrowState({
      x: archerPos.x,
      y: archerPos.y,
      vx: initialVelocity * Math.cos(rad),
      vy: initialVelocity * Math.sin(rad),
      rotation: -angle,
    });
  }, [gameState, angle, power, dimensions.width, archerPos]);

  const gameLoop = useCallback(() => {
    let newState = { ...arrowState };
    newState.x += newState.vx;
    newState.y += newState.vy;
    newState.vy += GRAVITY;
    newState.rotation = (Math.atan2(newState.vy, newState.vx) * 180) / Math.PI;

    // Collision detection with target
    const arrowLength = dimensions.width * 0.08 * 0.9; // Arrow is 90% of the box
    const rotationRad = newState.rotation * Math.PI / 180;
    const arrowTipX = newState.x + arrowLength * Math.cos(rotationRad);
    const arrowTipY = newState.y + arrowLength * Math.sin(rotationRad);
    const dist = Math.sqrt(Math.pow(arrowTipX - targetPos.x, 2) + Math.pow(arrowTipY - targetPos.y, 2));
    
    if (dist < dimensions.width * 0.035) { // Adjusted hit radius
      setGameState('hit');
      playWinSound();
      cancelAnimationFrame(animationFrameId.current!);
      setArrowState(newState); // Final update to show arrow in target
      return;
    }
    
    // Boundary checks
    if (newState.y > dimensions.height || newState.x > dimensions.width || newState.x < 0) {
      resetGame();
      return;
    }

    setArrowState(newState);
    animationFrameId.current = requestAnimationFrame(gameLoop);
  }, [arrowState, dimensions, targetPos, playWinSound, resetGame]);

  useEffect(() => {
    if (!isClient) return;

    if (gameState === 'firing') {
      animationFrameId.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [gameState, gameLoop, isClient]);
  
  const arrowHeight = dimensions.width * 0.08;

  return (
    <main className="relative w-full h-full bg-background overflow-hidden font-body flex flex-col items-center justify-center p-4">
      <div
        ref={gameAreaRef}
        className="relative w-full max-w-5xl aspect-[16/9] rounded-lg shadow-2xl overflow-hidden border-4 border-white/50"
      >
        {isClient ? (
          <>
            <div className="absolute inset-0 bg-gradient-to-b from-blue-300 to-blue-400" />
            <div className="absolute bottom-0 left-0 right-0 h-[15%] bg-gradient-to-t from-green-500 to-green-400" />
            <div className="absolute bottom-[14%] left-0 right-0 h-[5%] bg-green-600/20 rounded-t-full" />
            
            <ArcherIcon
              className="text-primary absolute transition-transform duration-200"
              style={{ 
                width: '10%',
                height: 'auto',
                left: `${archerPos.x - dimensions.width * 0.05}px`, 
                top: `${archerPos.y - dimensions.width * 0.05}px`,
                transform: `rotate(${-angle}deg)`,
                transformOrigin: '50% 50%',
              }}
            />

            {gameState === 'ready' && (
              <ArrowIcon
                className="text-yellow-900/70 absolute"
                style={{ 
                  width: '8%',
                  left: `${arrowState.x}px`,
                  top: `${arrowState.y - arrowHeight / 2}px`,
                  transform: `rotate(${-angle}deg)`,
                  transformOrigin: '0% 50%',
                }}
              />
            )}
            
            {(gameState === 'firing' || gameState === 'hit') && (
               <ArrowIcon
                 className="text-yellow-900 absolute"
                 style={{
                   width: '8%',
                   left: `${arrowState.x}px`,
                   top: `${arrowState.y - arrowHeight / 2}px`,
                   transform: `rotate(${arrowState.rotation}deg)`,
                   transformOrigin: '0% 50%',
                 }}
               />
            )}

            <TargetIcon
              className="absolute"
              style={{
                width: '10%',
                height: 'auto',
                left: `${targetPos.x - dimensions.width * 0.05}px`,
                top: `${targetPos.y - dimensions.width * 0.05}px`,
              }}
            />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-blue-300 to-blue-400 flex items-center justify-center text-white font-bold text-2xl">
            Loading Game...
          </div>
        )}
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
          <Button onClick={launchArrow} disabled={gameState === 'firing' || !isClient} size="lg" className="w-full h-14 text-2xl font-bold tracking-wider">
            {gameState === 'firing' ? 'Flying...' : 'LAUNCH'}
            <HeartIcon className={cn("ml-2 transition-all", gameState === 'firing' ? "animate-ping" : "")} />
          </Button>
        </div>
      </div>

      <AlertDialog open={gameState === 'hit'}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-3xl font-bold text-secondary-foreground flex justify-center items-center gap-2">
              <HeartIcon className="text-primary w-8 h-8" />
              Arrow Struck!
              <HeartIcon className="text-primary w-8 h-8" />
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-xl py-6 !text-foreground font-semibold">
              happy valentines bebe samsam ko, I love you!
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={resetGame} className="w-full text-lg h-12">Play Again</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
