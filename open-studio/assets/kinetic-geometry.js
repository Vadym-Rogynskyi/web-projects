const TAU=2*Math.PI;
function mesh(point,a,b,time,columns,rows){
 const grid=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++)grid.push(point(i/columns,j/rows,a,b,time));
 return grid;
}
function facets(grid,n,m,yaw,pitch,zoom,hue){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const vs=grid.map(([x,y,z])=>{let dx=cy*x-sy*z,dz=sy*x+cy*z,dy=cp*y-sp*dz,depth=sp*y+cp*dz;
 let scale=zoom*640/(5.2-depth);return [400+scale*dx,234-scale*dy,depth,dx,dy]});
 let faces=[];
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
 let k=j*(n+1)+i,pts=[vs[k],vs[k+1],vs[k+n+2],vs[k+n+1]],p=pts[0],r=pts[1],s=pts[3];
 let ax=r[3]-p[3],ay=r[4]-p[4],az=r[2]-p[2],bx=s[3]-p[3],by=s[4]-p[4],bz=s[2]-p[2];
 let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,len=Math.hypot(nx,ny,nz)||1,sign=nz<0?-1:1;
 let lit=(nx*-.38+ny*.68+nz*.58)*sign/len;
 let tone=hue+34*(i/n)+12*(j/m),light=38+21*lit+8*j/m;
 faces.push({pts,z:pts.reduce((k,p)=>k+p[2],0)/4,color:'hsl('+tone.toFixed(1)+',62%,'+light.toFixed(1)+'%)',edge:i%6===0||j%6===0});
 }
 return faces.sort((a,b)=>a.z-b.z)
}
