(function(){
    const wards=new Map(json_Wards.features.map(f=>[f.properties.fid,f.properties]));
    const names=['Markets','Men','Women','Leaders','Motor parks'];
    const sites=SiteScope.sources.filter(s=>!s.health);
    const control=L.control({position:'topright'});let panel;
    control.onAdd=()=>{panel=L.DomUtil.create('details','area-summary');panel.open=innerWidth>=650;panel.innerHTML='<summary>Sites and catchment areas</summary><div class="area-summary-body"><strong id="area-scope"></strong><div id="area-scale"></div><div class="summary-columns"><section class="sites-column"><h3>Identified community sites</h3><div class="summary-table-wrap"><table id="lga-site-summary"></table></div><p id="site-summary-total"></p></section><section class="catchment-column"><h3>Catchment / service gap (km²)</h3><div id="scope-area"></div><div class="summary-table-wrap"><table id="scenario-area-summary"></table></div></section></div></div>';L.DomEvent.disableClickPropagation(panel);L.DomEvent.disableScrollPropagation(panel);return panel;};control.addTo(map);
    function cell(row,value,header=false){const el=document.createElement(header?'th':'td');el.textContent=value;if(header)el.scope='col';row.append(el);}
    function table(id,headers,rows){const t=document.getElementById(id),head=document.createElement('thead'),body=document.createElement('tbody'),tr=document.createElement('tr');headers.forEach(h=>cell(tr,h,true));head.append(tr);rows.forEach(values=>{const r=document.createElement('tr');values.forEach(v=>cell(r,v));body.append(r);});t.replaceChildren(head,body);}
    function scopeKey(sel){if(sel?.ward){return sel.lga?'ward:'+sel.ids[0]:'name:'+sel.ward;}return sel?.lga?'lga:'+sel.lga:'all';}
    const activeScenarios=()=>catchmentLayers.scenarios.filter(s=>s.family!=='Other'&&map.hasLayer(s.group));
    const populationSection=document.createElement('div');
    populationSection.innerHTML='<h3 id="wra-heading">WRA population</h3><div class="summary-table-wrap"><table id="wra-summary"></table></div>';
    panel.querySelector('.catchment-column').append(populationSection);
    const htrNote=document.createElement('p');populationSection.append(htrNote);
    function renderPopulation(){
        const key=scopeKey(window.boundarySelection);
        const selected=activeScenarios(),whole=n=>n==null?'—':Math.round(n).toLocaleString();
        const rows=[['Total WRA',...selected.map(()=>whole(wraSummary.scopeTotals[key]))]];
        [['Catchment population WRA','covered'],['Service-Gap Pop WRA','gap'],['Excess WRA','excess'],['Underserved WRA','underserved']].forEach(([name,field])=>rows.push([name,...selected.map(s=>whole(wraSummary.scenarios[s.id].scopes[key][field]))]));
        document.getElementById('wra-heading').textContent=selected.length?'WRA population · PHCC':'WRA population · select PHCC';
        table('wra-summary',selected.length?['Population measure',...selected.map(s=>s.family==='Other'?'Secondary / tertiary':s.family)]:['Population measure','WRA'],selected.length?rows:[['Total WRA',whole(wraSummary.scopeTotals[key])]]);
        const body=document.querySelector('#wra-summary tbody'),sel=window.boundarySelection;
        const facilities=body.insertRow(1);
        facilities.dataset.wra='facilities';facilities.id='facility-total';
        cell(facilities,'Health facilities');cell(facilities,whole(countHealthFacilities(sel?.active?sel.ids:null)));
        if(selected.length)['covered','gap','excess','underserved'].forEach((field,i)=>{
            const line=body.rows[i+2];line.dataset.wra=field;
            if(wraDefinitions[field]){
                const note=document.createElement('small');note.textContent=wraDefinitions[field];line.cells[0].append(note);
            }
        });
        function addHtr(place,scope){
            const line=body.insertRow();line.dataset.wra='htr';
            cell(line,'Hard-to-reach WRA');cell(line,htrValue(scope));
            if(place){const heading=document.createElement('strong');heading.textContent=place;line.cells[0].prepend(heading);}
        }
        addHtr(sel?.ward?sel.ward+' Ward':sel?.lga?sel.lga+' LGA':'All LGAs',key);
        if(sel?.ward){
            const parents=new Set(sel.ids.map(id=>wards.get(id).lga));
            parents.forEach(name=>addHtr(name+' LGA','lga:'+name));
        }
        htrNote.textContent=key==='all'?'Identified areas total '+htrValue('source')+' WRA, including '+htrValue('outside')+' outside mapped wards.':'';
    }
    function render(){
        const sel=window.boundarySelection,key=scopeKey(sel),groups=new Map();let total=0;
        panel.classList.toggle('lga-selected',!!sel?.lga);
        const lgAs=sel?.lga?[sel.lga]:[...new Set([...wards.values()].filter(w=>!sel?.ward||w.ward===sel.ward).map(w=>w.lga))].sort();lgAs.forEach(lga=>groups.set(lga,[0,0,0,0,0]));
        const selectedIds=new Set(sel?.ids||[]);
        sites.forEach((s,i)=>s.markers.forEach(m=>{if(sel?.active&&!m.siteDetails.wards.some(id=>selectedIds.has(id)))return;total++;let lgas=[...new Set(m.siteDetails.wards.filter(id=>!sel?.active||selectedIds.has(id)).map(id=>wards.get(id)?.lga).filter(Boolean))];if(sel?.lga)lgas=lgas.filter(lga=>lga===sel.lga);if(!lgas.length&&!sel?.active)lgas=['Outside boundaries'];lgas.forEach(lga=>{if(!groups.has(lga))groups.set(lga,[0,0,0,0,0]);groups.get(lga)[i]++;});}));
        document.getElementById('area-scope').textContent=sel?.active?[sel.lga,sel.ward].filter(Boolean).join(' / '):'All LGAs';
        const entries=[...groups];
        table('lga-site-summary',['Site type',...entries.map(([lga])=>lga)],[...names.map((name,i)=>[name,...entries.map(([,counts])=>counts[i])]),['Total',...entries.map(([,counts])=>counts.reduce((a,b)=>a+b,0))]]);
        document.getElementById('site-summary-total').textContent=total.toLocaleString()+' community sites';
        const totalArea=catchmentSummary.scopeAreas[key];document.getElementById('scope-area').textContent='Selected boundary area: '+totalArea.toLocaleString(undefined,{maximumFractionDigits:2})+' km²';
        table('scenario-area-summary',['Scenario','Catchment','Gap'],activeScenarios().map(s=>{const a=s.areas[key];return [s.family+' · 2 km',a.covered.toFixed(2)+' km²',a.gap.toFixed(2)+' km²'];}));
        updateScale();renderPopulation();
    }
    function updateScale(){document.getElementById('area-scale').textContent='Approx. scale 1:'+Math.round(mapScaleDenominator(map)).toLocaleString();}
    map.on('boundaryfilterchange sitescopechange',render);map.on('zoomend moveend resize',updateScale);render();
    let populationUpdate;
    map.on('layeradd layerremove',e=>{
        if(!catchmentLayers.scenarios.some(s=>s.group===e.layer))return;
        clearTimeout(populationUpdate);populationUpdate=setTimeout(render,0);
    });
})();
