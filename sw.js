self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(clients.claim()));
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(_){}
 e.waitUntil(self.registration.showNotification(d.title||"Schedule",{body:d.body||"",tag:d.tag,icon:"/icon-192.png",badge:"/icon-192.png",renotify:true}))});
self.addEventListener("notificationclick",e=>{e.notification.close();
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow("/")))});
