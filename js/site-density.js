/* Descriptive point-density display: equal weight per recorded site. */
function createSiteDensity(map){
    const ClippedHeat=L.HeatLayer.extend({
        _redraw:function(){
            // Leaflet also reads maxZoom to enable the checkbox; keep its display
            // limit separate from the heat plugin's intensity reference zoom.
            const displayMaxZoom=this.options.maxZoom;this.options.maxZoom=13;
            try{L.HeatLayer.prototype._redraw.call(this);}finally{this.options.maxZoom=displayMaxZoom;}
            const selection=window.boundarySelection;
            if(!selection?.active)return;
            const ids=new Set(selection.ids),ctx=this._canvas.getContext('2d');
            ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';ctx.beginPath();
            json_Wards.features.filter(f=>ids.has(f.properties.fid)).forEach(f=>{
                const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
                polygons.forEach(polygon=>polygon.forEach(ring=>{
                    ring.forEach(([lon,lat],i)=>{const p=map.latLngToContainerPoint([lat,lon]);if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);});
                    ctx.closePath();
                }));
            });
            ctx.fill('evenodd');ctx.restore();
        },
        onAdd:function(map){L.HeatLayer.prototype.onAdd.call(this,map);this._canvas.style.pointerEvents='none';this._canvas.style.opacity='0.7';}
    });
    const layer=new ClippedHeat([],{radius:25,blur:20,max:8,maxZoom:19,minOpacity:0.05,gradient:{0.15:'#2c7bb6',0.4:'#00b8a9',0.65:'#ffff8c',0.85:'#fdae61',1:'#d7191c'}});
    function update(){
        const sources=(window.SiteScope?.sources||[]).filter(s=>s.name==='Markets_5'||s.name==='Womengatheringpoints_3');
        const points=sources.flatMap(s=>s.markers.filter(m=>SiteScope.includes(m)).map(m=>{const p=m.getLatLng();return [p.lat,p.lng,1];}));
        layer.setLatLngs(points);layer.siteCount=points.length;
    }
    map.on('sitescopechange',update);map.on('resize',()=>{if(map.hasLayer(layer))layer._reset();});
    return {layer,update,tree:{label:'Density heatmap · women + markets',layer,collapsed:false,children:[
        {label:'Women gathering points + markets'},
        {label:'<span style="display:inline-block;width:100px;height:8px;background:linear-gradient(to right,#2c7bb6,#00b8a9,#ffff8c,#fdae61,#d7191c)"></span> Lower → Higher'},
        {label:'<small>Equal weight · relative density varies with zoom</small>'}
    ]}};
}
