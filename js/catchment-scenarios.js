function mapScaleDenominator(map){
    const y=map.getSize().y/2;
    return map.distance(map.containerPointToLatLng([0,y]),map.containerPointToLatLng([100,y]))/100*96/0.0254;
}
function createCatchmentScenarios(map){
    const colors={'Below range':'#9fcad5','Within range':'#278776','Above range':'#bd3554','Other facilities':'#9fcad5'};
    const scenarios=catchmentSummary.scenarios.filter(info=>info.mode==='2km').map(info=>({...info,layers:new Map(),data:null,promise:null}));
    const status=L.control({position:'bottomright'});let statusEl;
    status.onAdd=()=>{statusEl=L.DomUtil.create('div','catchment-status');statusEl.hidden=true;return statusEl;};status.addTo(map);
    const pending=new Set(),failed=new Set();
    function statusText(){statusEl.hidden=!pending.size&&!failed.size;statusEl.textContent=failed.size?'Some catchments could not load. Toggle the scenario off and on to retry.':pending.size?'Loading catchment polygons…':'';}
    function show(s){
        if(!s.data)return;
        const selected=window.boundarySelection,ids=new Set(selected?.ids||[]);
        const labelCandidates=new Map();s.labels.clearLayers();
        s.layers.forEach((layer,category)=>{
            layer.clearLayers();
            if(!map.hasLayer(layer))return;
            layer.addData({type:'FeatureCollection',features:s.data.features.filter(f=>f.properties.category===category&&(!selected?.active||ids.has(f.properties.ward_id)))});
            layer.eachLayer(polygon=>{
                const f=polygon.feature,p=f.properties,b=polygon.getBounds(),size=(b.getEast()-b.getWest())*(b.getNorth()-b.getSouth());
                const previous=labelCandidates.get(p.fac_id);
                if(!previous||size>previous.size)labelCandidates.set(p.fac_id,{polygon,p,size});
            });
        });
        labelCandidates.forEach(({polygon,p})=>{
            if(p.wra===null||!Number.isFinite(Number(p.wra)))return;
            const el=document.createElement('span');el.textContent=Math.round(Number(p.wra)).toLocaleString()+' WRA';
            L.tooltip({permanent:true,direction:'center',className:'catchment-wra-label',opacity:1,interactive:false})
                .setLatLng(polygon.getCenter()).setContent(el).addTo(s.labels);
        });
    }
    async function load(s){
        if(s.data){show(s);return;}
        if(s.promise)return s.promise;
        pending.add(s.id);failed.delete(s.id);statusText();
        s.promise=fetch(s.file).then(r=>{if(!r.ok)throw Error('Catchment fetch '+r.status);return r.json();}).then(data=>{s.data=data;show(s);}).catch(e=>{failed.add(s.id);console.error(e);}).finally(()=>{pending.delete(s.id);s.promise=null;statusText();});
        return s.promise;
    }
    scenarios.forEach(s=>{
        s.labels=L.layerGroup();
        const pane='catchment-'+s.id;map.createPane(pane);Object.assign(map.getPane(pane).style,{zIndex:350,opacity:'0.15',mixBlendMode:'multiply'});
        const categories=s.family==='Other'?['Other facilities']:['Below range','Within range','Above range'];
        categories.forEach(category=>{
            const layer=L.geoJSON(null,{pane,renderer:L.svg({pane}),style:{color:colors[category],weight:0.5,opacity:1,fillColor:colors[category],fillOpacity:1,className:'catchment-feature'},onEachFeature(f,polygon){
                const el=document.createElement('div');
                [f.properties.facility_name,s.name,f.properties.category,'WRA: '+Number(f.properties.wra).toLocaleString(undefined,{maximumFractionDigits:0})].forEach(value=>{const line=document.createElement('div');line.textContent=value;el.append(line);});polygon.bindPopup(el);
            }});s.layers.set(category,layer);
        });
        s.group=L.layerGroup([...s.layers.values(),s.labels]);
    });
    const noScenario=L.layerGroup();
    map.on('layeradd',e=>{
        if(e.layer===noScenario){scenarios.filter(s=>s.family!=='Other').forEach(s=>map.removeLayer(s.group));return;}
        const chosen=scenarios.find(s=>s.group===e.layer&&s.family!=='Other');
        if(chosen){map.removeLayer(noScenario);scenarios.filter(s=>s.family!=='Other'&&s!==chosen).forEach(s=>map.removeLayer(s.group));}
    });
    map.on('layeradd',e=>{const s=scenarios.find(s=>[...s.layers.values()].includes(e.layer));if(s)load(s);});
    map.on('layerremove',e=>{const s=scenarios.find(s=>[...s.layers.values()].includes(e.layer));if(s)e.layer.clearLayers();});
    map.on('boundaryfilterchange',()=>scenarios.forEach(show));
    function node(s){const result={label:'<span data-scenario-choice="'+s.id+'">'+(s.family==='Other'?s.name:s.family+' scenario · '+(s.family==='PHC'?'449.2–1,123':'2,246–4,492')+' WRA')+'</span>',layer:s.group,collapsed:true,children:[...s.layers].map(([cat])=>({label:'<span class="catchment-key" data-scenario="'+s.id+'" style="background:'+colors[cat]+'"></span> '+cat}))};if(s.family!=='Other')result.radioGroup='catchment-scenario';return result;}
    const tree=[{label:'Catchment Area (within 2km distance)',collapsed:true,children:scenarios.filter(s=>s.family!=='Other').sort((a,b)=>a.family.localeCompare(b.family)).map(node)}];
    tree.push({label:'Hide PHC / PHCC scenarios',layer:noScenario,radioGroup:'catchment-scenario'});
    tree.push(node(scenarios.find(s=>s.family==='Other')));
    scenarios.filter(s=>s.id==='phc_2km'||s.id==='secondary_2km').forEach(s=>s.group.addTo(map));
    return {tree,scenarios,ready:()=>Promise.all(scenarios.map(s=>s.promise).filter(Boolean))};
}
