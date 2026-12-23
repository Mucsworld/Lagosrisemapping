function htrValue(key){
    const data=hardToReach.totals[key];
    if(!data)return '0';
    return data[1]?Math.round(data[0]).toLocaleString('en-NG'):'No data';
}
function countHealthFacilities(ids){
    const selected=ids && new Set(ids);
    return json_HealthFacilities.features.filter(f=>!selected||json_SiteDetails.HealthFacilities[f.properties.fid].wards.some(id=>selected.has(id))).length;
}
/* Boundary selection also scopes site markers and the attribute table. */
function createWardBoundaries(map) {
    'use strict';
    map.createPane('wardBoundaries');
    map.getPane('wardBoundaries').style.zIndex = 400;
    map.createPane('wardLabels');
    map.getPane('wardLabels').style.zIndex = 450;
    map.getPane('wardLabels').style.pointerEvents = 'none';
    const labels=L.layerGroup(), group=L.layerGroup().addTo(map);
    const safeText=value=>{const el=document.createElement('span');el.textContent=value;return el;};
    const hover=L.DomUtil.create('div','ward-hover',map.getContainer());
    hover.hidden=true;
    let current=null, pinned=null;
    function card(p){
        const key='ward:'+p.fid;
        const scenario=window.catchmentLayers?.scenarios.find(s=>s.family!=='Other'&&map.hasLayer(s.group));
        const box=document.createElement('div');box.className='ward-stats';
        const title=document.createElement('strong');title.textContent=p.ward+' · '+p.lga+' LGA';box.append(title);
        const definitions={
            excess:'WRA within catchment exceeding facility benchmark.',
            underserved:'WRA with limited healthcare access: service gap WRA + excess WRA',
            htr:'WRA in areas with significant physical access barriers.'
        };
        function row(name,value,field,place){
            const line=document.createElement('div');
            if(field)line.dataset.wra=field;
            if(place){const heading=safeText(place);heading.className='ward-place';line.append(heading);}
            line.append(safeText(name),safeText(value));
            if(definitions[field]){
                const note=document.createElement('small');note.textContent=definitions[field];line.append(note);
            }
            box.append(line);
        }
        row('Ward area',catchmentSummary.scopeAreas[key].toFixed(2)+' km²');
        if(scenario){
            const area=scenario.areas[key];
            row('Catchment / service gap (km²)',scenario.family+' · 2 km');
            row('Catchment',area.covered.toFixed(2)+' km²');
            row('Service gap',area.gap.toFixed(2)+' km²');
        }
        row('WRA population',scenario?.family||'');
        const whole=n=>Math.round(n).toLocaleString('en-NG');
        row('Total WRA',whole(wraSummary.scopeTotals[key]));
        row('Health facilities',countHealthFacilities([p.fid]).toLocaleString(),'facilities');
        if(scenario){
            const v=wraSummary.scenarios[scenario.id].scopes[key];
            for(const [label,field] of [['Catchment population WRA','covered'],['Service-Gap Pop WRA','gap'],['Excess WRA','excess'],['Underserved WRA','underserved']])row(label,whole(v[field]),field);
        }else box.append(safeText('Select PHCC to see coverage.'));
        row('Hard-to-reach WRA',htrValue(key),'htr',p.ward+' Ward');
        row('Hard-to-reach WRA',htrValue('lga:'+p.lga),'htr',p.lga+' LGA');
        return box;
    }
    function hide(){current=null;hover.hidden=true;}
    function preview(e){
        if(pinned||e.originalEvent?.buttons||e.originalEvent?.sourceCapabilities?.firesTouchEvents)return;
        if(current!==e.target){
            current=e.target;hover.replaceChildren(card(current.feature.properties));hover.hidden=false;
        }
        const {x,y}=e.containerPoint,size=map.getSize();
        const left=x+hover.offsetWidth+24<size.x?x+14:x-hover.offsetWidth-14;
        hover.style.left=Math.max(4,left)+'px';
        hover.style.top=Math.max(4,Math.min(y-32,size.y-hover.offsetHeight-6))+'px';
    }
    map.on('movestart boundaryfilterchange popupopen',hide);
    map.getContainer().addEventListener('mouseleave',hide);
    map.on('layeradd layerremove',e=>{
        if(!window.catchmentLayers?.scenarios.some(s=>s.group===e.layer))return;
        hide();
        if(pinned)pinned.setPopupContent(card(pinned.feature.properties));
    });
    const polygons=L.geoJSON(null,{
        pane:'wardBoundaries',
        style:{color:'#6b3294',weight:3,opacity:0.9,fillColor:'#af82cf',fillOpacity:0.06},
        onEachFeature(feature,layer){
            layer.bindPopup(()=>card(feature.properties),{maxWidth:285,maxHeight:Math.min(510,Math.floor(innerHeight*.72))});
            layer.on('mouseover mousemove',preview);
            layer.on('mouseout remove',hide);
            layer.on('popupopen',()=>{pinned=layer;hide();});
            layer.on('popupclose',()=>{if(pinned===layer)pinned=null;});
        }
    }).addTo(group);
    const control=L.control({position:'topleft'});
    let lga,ward,count;
    const features=json_Wards.features;
    let shown=features;
    function options(select,values,all){
        select.replaceChildren(new Option(all,''));
        [...new Set(values)].sort((a,b)=>a.localeCompare(b)).forEach(v=>select.add(new Option(v,v)));
    }
    function updateLabels(){
        labels.clearLayers();
        if(mapScaleDenominator(map)>100000)return;
        shown.forEach(f=>{
            const content=safeText(f.properties.ward);
            L.tooltip({pane:'wardLabels',permanent:true,direction:'center',className:'ward-label',interactive:false,opacity:1})
                .setLatLng(f.properties.label_point).setContent(content).addTo(labels);
        });
    }
    function render(zoom){
        shown=features.filter(f=>(!lga.value||f.properties.lga===lga.value)&&(!ward.value||f.properties.ward===ward.value));
        polygons.clearLayers().addData({type:'FeatureCollection',features:shown});
        count.textContent=shown.length+' of '+features.length+' ward boundaries';
        updateLabels();
        window.boundarySelection={active:!!(lga.value||ward.value),ids:shown.map(f=>f.properties.fid),lga:lga.value,ward:ward.value};
        map.fire('boundaryfilterchange');
        if(zoom){group.addTo(map);const bounds=polygons.getBounds();if(bounds.isValid())map.fitBounds(bounds,{padding:[25,25],maxZoom:ward.value?18:15,animate:false});}
    }
    control.onAdd=function(){
        const box=L.DomUtil.create('details','ward-filter');
        box.open=window.innerWidth>=650;
        box.innerHTML='<summary>Ward boundaries</summary><div class="ward-filter-body"><label for="boundary-lga">LGA</label><select id="boundary-lga"></select><label for="boundary-ward">Ward</label><select id="boundary-ward"></select><button type="button" id="boundary-reset">Show all wards and sites</button><div id="boundary-count" role="status"></div><div id="boundary-sites" role="status"></div><small>Filters apply to boundaries, scenarios, points and tables. Labels: wards 1:100,000; catchment WRA 1:15,000; gaps 1:15,000 (1:18,000 in six large LGAs); sites 1:5,000, or closer.</small></div>';
        lga=box.querySelector('#boundary-lga');ward=box.querySelector('#boundary-ward');count=box.querySelector('#boundary-count');
        options(lga,features.map(f=>f.properties.lga),'All LGAs');
        options(ward,features.map(f=>f.properties.ward),'All wards');
        lga.onchange=()=>{options(ward,features.filter(f=>!lga.value||f.properties.lga===lga.value).map(f=>f.properties.ward),'All wards');render(true);};
        ward.onchange=()=>render(true);
        box.querySelector('button').onclick=()=>{lga.value='';options(ward,features.map(f=>f.properties.ward),'All wards');render(true);};
        L.DomEvent.disableClickPropagation(box);L.DomEvent.disableScrollPropagation(box);
        return box;
    };
    control.addTo(map);labels.addTo(group);render(false);map.on('zoomend moveend resize',updateLabels);
    return group;
}


