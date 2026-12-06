import { nextDate } from '@/config/brand';
import type { State, Shop, Service } from '@/lib/api/contracts';
const catalog = (base: number, ladies = false): Service[] => [
 {id:base+1,name:ladies?'Signature haircut':'Signature haircut',category:'Haircut',description:'Consultation, precision cut and a fresh finish.',price:ladies?55000:25000,minutes:30,active:true},
 {id:base+2,name:ladies?'Hair color & finish':'Beard trim & shape',category:ladies?'Hair color':'Beard',description:'A considered refresh, tailored to you.',price:ladies?180000:15000,minutes:ladies?90:15,active:true},
 {id:base+3,name:'Refreshing facial',category:'Facial',description:'Cleanse, exfoliate and restore your glow.',price:60000,minutes:45,active:true},
 {id:base+4,name:'Head massage',category:'Spa',description:'Unwind with a relaxing head massage.',price:20000,minutes:20,active:true},
];
export function seed(): State {
 const shops:Shop[] = [
 {id:1,ownerId:2,name:'The Gentleman’s Studio',type:'GENTS',area:'Wright Town',address:'18, Model Road, Wright Town, Jabalpur',description:'Classic craft. A fresh perspective. A neighborhood grooming studio for thoughtful cuts, sharp beards and a little time for yourself.',image:'gents',approval:'APPROVED',operational:'ACTIVE',services:catalog(100),start:9,end:21,autoConfirm:false,window:7,notice:30,buffer:5,reason:'',history:['Demo application approved']},
 {id:2,ownerId:3,name:'Bloom Beauty Lounge',type:'LADIES',area:'Vijay Nagar',address:'42, Ahinsa Chowk, Vijay Nagar, Jabalpur',description:'A light-filled space for hair, beauty and your next little reset. Personal consultations and unhurried care.',image:'ladies',approval:'APPROVED',operational:'ACTIVE',services:catalog(200,true),start:10,end:20,autoConfirm:true,window:7,notice:30,buffer:5,reason:'',history:['Demo application approved']},
 {id:3,ownerId:2,name:'Studio 23 — Hair & Co.',type:'UNISEX',area:'Napier Town',address:'23, Russell Chowk, Napier Town, Jabalpur',description:'Good hair for everyone. Modern styling, easy conversations and a welcoming chair in the heart of the city.',image:'hero',approval:'APPROVED',operational:'ACTIVE',services:catalog(300),start:10,end:21,autoConfirm:true,window:7,notice:30,buffer:5,reason:'',history:['Demo application approved']},
 {id:4,ownerId:3,name:'The Quiet Chair',type:'UNISEX',area:'Civil Lines',address:'8, South Civil Lines, Jabalpur',description:'A small, calm neighborhood salon. Bookings are currently paused.',image:'ladies',approval:'APPROVED',operational:'PAUSED',services:catalog(400),start:10,end:19,autoConfirm:true,window:7,notice:30,buffer:5,reason:'Short renovation break',history:['Demo application approved']},
 {id:5,ownerId:2,name:'New Leaf Salon',type:'UNISEX',area:'Gorakhpur',address:'16, Main Road, Gorakhpur, Jabalpur',description:'A new neighborhood studio, awaiting its marketplace review.',image:'gents',approval:'PENDING',operational:'ACTIVE',services:catalog(500),start:9,end:20,autoConfirm:false,window:7,notice:30,buffer:5,reason:'',history:['Application submitted for review']},
 ];
 const staff = shops.flatMap(s => [{id:s.id*10+1,shopId:s.id,name:s.type==='LADIES'?'Ananya Sharma':'Arjun Patel',serviceIds:s.services.map(x=>x.id),active:true,start:s.start,end:s.end},{id:s.id*10+2,shopId:s.id,name:s.type==='LADIES'?'Meera Singh':'Kabir Khan',serviceIds:s.services.slice(0,3).map(x=>x.id),active:true,start:s.start+1,end:s.end}]);
 return {version:1,sessionId:null,shops,staff,users:[
 {id:1,name:'Aarav Sharma',email:'customer@demo.local',role:'CUSTOMER',shopIds:[],staffId:null,active:true,phone:'',preferences:true,password:'Demo123!'},
 {id:2,name:'Rohan Verma',email:'owner@demo.local',role:'OWNER',shopIds:[1,3,5],staffId:null,active:true,phone:'',preferences:true,password:'Demo123!'},
 {id:3,name:'Priya Mehta',email:'owner2@demo.local',role:'OWNER',shopIds:[2,4],staffId:null,active:true,phone:'',preferences:true,password:'Demo123!'},
 {id:4,name:'Arjun Patel',email:'staff@demo.local',role:'STAFF',shopIds:[1],staffId:11,active:true,phone:'',preferences:true,password:'Demo123!'},
 {id:5,name:'Demo Administrator',email:'admin@demo.local',role:'ADMIN',shopIds:[],staffId:null,active:true,phone:'',preferences:true,password:'Demo123!'},
 ],bookings:[],reviews:[
 {id:'r1',bookingId:'seed-1',shopId:1,customerName:'Dev M. (demo)',rating:5,text:'A thoughtful haircut and a really relaxed atmosphere. Loved the attention to detail.',date:nextDate(-3),hidden:false},
 {id:'r2',bookingId:'seed-2',shopId:1,customerName:'Rishi K. (demo)',rating:4,text:'Clean space, friendly team and a sharp beard trim.',date:nextDate(-5),hidden:false},
 {id:'r3',bookingId:'seed-3',shopId:2,customerName:'Nisha S. (demo)',rating:5,text:'The consultation made all the difference. Very happy with my new look.',date:nextDate(-2),hidden:false},
 {id:'r4',bookingId:'seed-4',shopId:3,customerName:'Aditi P. (demo)',rating:5,text:'Lovely studio and an easy booking experience.',date:nextDate(-4),hidden:false},
 ],blocks:[],notices:[],tickets:[],audit:['Fictional demo marketplace initialized']};
}
