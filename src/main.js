import Phaser from 'phaser';
import './style.css';
import {GameScene} from './core/GameScene.js';
const config={type:Phaser.CANVAS,parent:'phaser-root',width:1,height:1,transparent:true,backgroundColor:'rgba(0,0,0,0)',audio:{noAudio:true},scene:[GameScene],render:{antialias:true,roundPixels:false},input:{activePointers:3},scale:{mode:Phaser.Scale.NONE}};
const game=new Phaser.Game(config);
window.addEventListener('beforeunload',()=>game.destroy(true));
