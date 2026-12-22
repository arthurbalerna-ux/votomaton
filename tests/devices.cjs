const fs=require('node:fs')
module.exports={__esModule:true,default:'Svg',G:'Group',Circle:'Circle',Ellipse:'Ellipse',Rect:'Rect',Path:'Path',SafeAreaView:'SafeAreaView',Paths:{cache:process.env.VOTO_TEST_CACHE},Directory:class {constructor(cache,name){this.path=cache+'/'+name}get exists(){return fs.existsSync(this.path)}delete(){fs.rmSync(this.path,{recursive:true})}}}
