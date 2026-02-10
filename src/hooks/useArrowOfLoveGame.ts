'use client';

import { useState, useEffect, useRef, useCallback, RefObject } from 'react';
import * as Tone from 'tone';

const GRAVITY = 0.15;

const levels = {
  1: { arrows: 5, targetBehavior: 'static' as const },
  2: { arrows: 4, targetBehavior: 'moving' as const },
  3: { arrows: 3, targetBehavior: 'disappearing' as const },
};

export type Level = keyof typeof levels;

export const useArrowOfLoveGame = (gameAreaRef: RefObject<HTMLDivElement>) => {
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

  const animationFrameId = useRef<number>();
  const synth = useRef<Tone.Synth | null>(null);
  const baseTargetY = useRef(0);
  
  // Refs to avoid stale closures in game loops
  const mutableState = useRef({
    arrowState,
    targetPos,
    targetIsVisible,
    arrowsLeft,
    level,
    dimensions,
  });
  mutableState.current = { arrowState, targetPos, targetIsVisible, arrowsLeft, level, dimensions };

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
  }, [gameAreaRef]);

  const resetForLevel = useCallback((levelToReset: Level) => {
    setArrowsLeft(levels[levelToReset].arrows);
    setTargetIsVisible(true);
    setAngle(45);
    setPower(50);
    if (archerPos.x > 0 && archerPos.y > 0) {
      setArrowState(prev => ({ ...prev, x: archerPos.x, y: archerPos.y - 5, vx: 0, vy: 0, rotation: 0 }));
    }
  }, [archerPos]);
  
  useEffect(() => {
    setIsClient(true);
    if (Tone.getContext().state !== 'running') {
        Tone.start();
    }
    synth.current = new Tone.Synth().toDestination();
    
    const handleResize = () => setupPositions();
    window.addEventListener('resize', handleResize);
    setupPositions();
    
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [setupPositions]);

  useEffect(() => {
    if (gameState === 'ready') {
      resetForLevel(level);
    }
  }, [level, gameState, resetForLevel]);
  
  useEffect(() => {
    if (levels[level].targetBehavior !== 'moving' && levels[level].targetBehavior !== 'disappearing') return;
    if (gameState !== 'ready' && gameState !== 'firing') return;

    let animId: number;
    const moveTarget = () => {
        const newY = baseTargetY.current + Math.sin(Date.now() / 800) * (dimensions.height * 0.1);
        setTargetPos(prev => ({ ...prev, y: newY }));
        animId = requestAnimationFrame(moveTarget);
    };
    animId = requestAnimationFrame(moveTarget);

    return () => cancelAnimationFrame(animId);
  }, [level, dimensions.height, gameState]);

  useEffect(() => {
    setTargetIsVisible(true);
    if (levels[level].targetBehavior !== 'disappearing') return;
    if (gameState !== 'ready' && gameState !== 'firing') return;
    
    const visibilityInterval = setInterval(() => {
        setTargetIsVisible(prev => !prev);
    }, 500);

    return () => clearInterval(visibilityInterval);
  }, [level, gameState]);


  const playWinSound = useCallback(() => {
    if (!synth.current) return;
    if (Tone.getContext().state !== 'running') Tone.start();
    const now = Tone.now();
    ["C5", "E5", "G5", "C6"].forEach((note, i) => {
      synth.current?.triggerAttackRelease(note, "16n", now + i * 0.15);
    });
  }, []);

  const handleWin = useCallback(() => {
    playWinSound();
    setGameState('hit');
    const currentLevel = mutableState.current.level;
    if (currentLevel < 3) {
        setDialogContent({
            title: `Level ${currentLevel} Complete!`,
            description: `On to the next challenge!`,
            buttonText: 'Next Level'
        });
    } else {
        setDialogContent({
            title: 'You Won My Heart!',
            description: 'happy valentines bebe samsam ko, I love you!',
            buttonText: 'Play Again?'
        });
    }
  }, [playWinSound]);

  const launchArrow = () => {
    if (gameState !== 'ready' || arrowsLeft <= 0) return;
    if (Tone.getContext().state !== 'running') Tone.start();
    
    setArrowsLeft(prev => prev - 1);
    
    const rad = -angle * (Math.PI / 180);
    const initialVelocity = (power / 100) * 20 * (dimensions.width / 800);

    setArrowState({
      x: archerPos.x,
      y: archerPos.y - 5,
      vx: initialVelocity * Math.cos(rad),
      vy: initialVelocity * Math.sin(rad),
      rotation: -angle,
    });
    setGameState('firing');
  };
  
  useEffect(() => {
    if (gameState !== 'firing') return;

    let animId: number;
    const gameLoop = () => {
      let currentArrow = mutableState.current.arrowState;
      const { targetPos, targetIsVisible, level, dimensions, arrowsLeft } = mutableState.current;

      currentArrow = {
        ...currentArrow,
        x: currentArrow.x + currentArrow.vx,
        y: currentArrow.y + currentArrow.vy,
        vy: currentArrow.vy + GRAVITY,
        rotation: (Math.atan2(currentArrow.vy, currentArrow.vx) * 180) / Math.PI,
      };
      setArrowState(currentArrow);
      
      const arrowLength = Math.min(dimensions.width * 0.08, 64);
      const rotationRad = currentArrow.rotation * Math.PI / 180;
      const arrowTipX = currentArrow.x + (arrowLength * 0.9) * Math.cos(rotationRad);
      const arrowTipY = currentArrow.y + (arrowLength * 0.9) * Math.sin(rotationRad);
      
      const dist = Math.sqrt(Math.pow(arrowTipX - targetPos.x, 2) + Math.pow(arrowTipY - targetPos.y, 2));
      
      const hitCondition = levels[level].targetBehavior !== 'disappearing' || targetIsVisible;
      if (dist < dimensions.width * 0.035 && hitCondition) {
        handleWin();
        return;
      }

      if (currentArrow.y > dimensions.height || currentArrow.x > dimensions.width || currentArrow.x < 0) {
        if (arrowsLeft > 0) {
          setGameState('ready');
        } else {
          setGameState('game_over');
          setDialogContent({
            title: 'Game Over',
            description: "You've run out of arrows!",
            buttonText: 'Try Again'
          });
        }
        return;
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [gameState, handleWin]);


  const handleDialogAction = () => {
    if (gameState === 'hit') {
        const nextLevel = (level < 3 ? level + 1 : 1) as Level;
        setLevel(nextLevel);
    } else if (gameState === 'game_over') {
        setLevel(1);
    }
    setGameState('ready');
  };

  return {
    isClient,
    angle,
    setAngle,
    power,
    setPower,
    level,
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
  };
};
