function mapScaleDenominator(map){
    const y=map.getSize().y/2;
    return map.distance(map.containerPointToLatLng([0,y]),map.containerPointToLatLng([100,y]))/100*96/0.0254;
}
function createCatchmentScenarios(map){
    const colors={'Below range':'#9fcad5','Within range':'#278776','Above range':'#bd3554','Other facilities':'#9fcad5'};
    const scenarios=catchmentSummary.scenarios.filter(info=>info.mode==='2km').map(info=>({...info,layers:new Map(),data:null,promise:null}));
    const facilities=new Map(json_HealthFacilities.features.map(f=>[Number(f.properties.fid),f]));
    const largeLgas=new Set(['Ikorodu','Alimosho','Ibeju Lekki','Badagry','Eti Osa','Ojo']);
    const largeLgaWards=new Set(json_Wards.features.filter(f=>largeLgas.has(f.properties.lga)).map(f=>f.properties.fid));
    const status=L.control({position:'bottomright'});let statusEl;
    status.onAdd=()=>{statusEl=L.DomUtil.create('div','catchment-status');statusEl.hidden=true;return statusEl;};status.addTo(map);
    const pending=new Set(),failed=new Set();
    function statusText(){statusEl.hidden=!pending.size&&!failed.size;statusEl.textContent=failed.size?'Some catchments could not load. Toggle the scenario off and on to retry.':pending.size?'Loading catchment polygons…':'';}
    function show(s){
        if(!s.data)return;
        const selected=window.boundarySelection,ids=new Set(selected?.ids||[]);
        s.layers.forEach((layer,category)=>{
            layer.clearLayers();
            if(!map.hasLayer(layer))return;
            layer.addData({type:'FeatureCollection',features:s.data.features.filter(f=>f.properties.category===category&&(!selected?.active||ids.has(f.properties.ward_id)))});
        });
        updateLabels(s);
    }
    function updateLabels(s){
        s.labels.clearLayers();
        if(!s.data||!map.hasLayer(s.group))return;
        const selected=window.boundarySelection,ids=new Set(selected?.ids||[]),scale=mapScaleDenominator(map);
        if(scale<=15000){
            const candidates=new Map();
            s.layers.forEach(layer=>layer.eachLayer(polygon=>candidates.set(Number(polygon.feature.properties.fac_id),polygon.feature.properties)));
            const markers=new Map((window.SiteScope?.sources||[]).filter(source=>source.health).flatMap(source=>source.markers.map(m=>[Number(m.feature.properties.fid),m])));
            candidates.forEach((p,id)=>{
                const facility=facilities.get(id),marker=markers.get(id);
                if(!facility||p.wra===null||!Number.isFinite(Number(p.wra)))return;
                if(selected?.active&&(!marker||!marker.siteDetails.wards.some(id=>ids.has(id))))return;
                const el=document.createElement('span');el.dataset.facilityId=id;el.title=facility.properties.facility_name;
                el.textContent=Math.round(Number(p.wra)).toLocaleString()+' WRA';
                const [lon,lat]=facility.geometry.coordinates;
                L.tooltip({permanent:true,direction:'right',offset:[10,16],className:'catchment-wra-label',opacity:1,interactive:false})
                    .setLatLng([lat,lon]).setContent(el).addTo(s.labels);
            });
        }
        if(s.family!=='Other'&&scale<=18000){
            (gapLabelPoints[s.id]||[]).filter(g=>!selected?.active||ids.has(g.ward_id)).forEach(g=>{
                const large=largeLgaWards.has(g.ward_id);if(scale>(large?18000:15000))return;
                const el=document.createElement('span');el.dataset.wardId=g.ward_id;el.textContent='gap-'+Math.round(g.wra).toLocaleString()+' WRA';
                L.tooltip({permanent:true,direction:'center',className:'ward-gap-label'+(large?' large-lga-gap-label':''),opacity:1,interactive:false})
                    .setLatLng(g.point).setContent(el).addTo(s.labels);
            });
        }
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
        const pane='catchment-'+s.id;map.createPane(pane);Object.assign(map.getPane(pane).style,{zIndex:350,opacity:'0.8',mixBlendMode:'normal'});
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
        const added=scenarios.find(s=>s.group===e.layer);if(added)updateLabels(added);
    });
    map.on('layeradd',e=>{const s=scenarios.find(s=>[...s.layers.values()].includes(e.layer));if(s)load(s);});
    map.on('layerremove',e=>{const s=scenarios.find(s=>[...s.layers.values()].includes(e.layer));if(s)e.layer.clearLayers();});
    map.on('boundaryfilterchange',()=>scenarios.forEach(show));
    map.on('zoomend moveend resize sitescopechange',()=>scenarios.forEach(updateLabels));
    function node(s){const result={label:'<span data-scenario-choice="'+s.id+'">'+(s.family==='Other'?s.name:s.family+' scenario · '+(s.family==='PHC'?'449.2–1,123':'2,246–4,492')+' WRA')+'</span>',layer:s.group,collapsed:true,children:[...s.layers].map(([cat])=>({label:'<span class="catchment-key" data-scenario="'+s.id+'" style="background:'+colors[cat]+'"></span> '+cat}))};if(s.family!=='Other')result.radioGroup='catchment-scenario';return result;}
    const tree=[{label:'Catchment Area (within 2km distance)',collapsed:true,children:scenarios.filter(s=>s.family!=='Other').sort((a,b)=>a.family.localeCompare(b.family)).map(node)}];
    tree.push({label:'Hide PHC / PHCC scenarios',layer:noScenario,radioGroup:'catchment-scenario'});
    tree.push(node(scenarios.find(s=>s.family==='Other')));
    scenarios.filter(s=>s.id==='phc_2km'||s.id==='secondary_2km').forEach(s=>s.group.addTo(map));
    return {tree,scenarios,ready:()=>Promise.all(scenarios.map(s=>s.promise).filter(Boolean))};
}
