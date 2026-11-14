import { validateEntry, validateBackup } from './validation.mjs';

export class LearningStore {
  constructor({request,storage,uuid}={}) {
    this.request=request || ((...args)=>fetch(...args));
    this.storage=storage || (typeof localStorage!=='undefined'?localStorage:null);
    this.uuid=uuid || (()=>crypto.randomUUID());
    this.listeners=new Set();this.account=null;this.busy=false;this.timer=null;
    this.snapshot={ready:false,user:null,values:{},revisions:{},pending:{},conflicts:{},guestBackup:null,status:'loading',lastSynced:null,storageError:false};
  }
  subscribe(callback){this.listeners.add(callback);return()=>this.listeners.delete(callback);}
  emit(){this.snapshot={...this.snapshot};for(const fn of this.listeners)fn(this.snapshot);}
  cacheKey(){return 'agent-fieldguide/1/'+(this.account || 'guest');}
  load(account){
    if(account && this.account===null){
      try{
        const raw=JSON.parse(this.storage?.getItem('agent-fieldguide/1/guest')||'null');
        const entries=Object.fromEntries(Object.entries(raw?.pending||{}).filter(([k,p])=>validateEntry(k,p.value)).map(([k,p])=>[k,p.value]));
        if(Object.keys(entries).length)this.snapshot.guestBackup={schema:'agent-fieldguide/1',entries};
      }catch{}
    }
    this.account=account;
    const clean={values:{},revisions:{},pending:{},conflicts:{}};
    try {
      const raw=JSON.parse(this.storage?.getItem(this.cacheKey())||'null');
      if(raw && raw.entries){for(const [key,value] of Object.entries(raw.entries)){if(validateEntry(key,value)){clean.values[key]=value;clean.revisions[key]=Number.isSafeInteger(raw.revisions?.[key])?raw.revisions[key]:0;}}}
      for(const [key,p] of Object.entries(raw?.pending||{})){if(validateEntry(key,p.value)&&Number.isSafeInteger(p.baseRevision)&&p.baseRevision>=0&&typeof p.mutationId==='string')clean.pending[key]=p;}
    }catch{}
    Object.assign(this.snapshot,clean);
  }
  persist(){
    try{this.storage?.setItem(this.cacheKey(),JSON.stringify({entries:this.snapshot.values,revisions:this.snapshot.revisions,pending:this.snapshot.pending}));this.snapshot.storageError=false;}
    catch{this.snapshot.storageError=true;}
  }
  get(key,fallback){return this.snapshot.values[key]??fallback;}
  set(key,value){
    if(!validateEntry(key,value))throw new Error('学习记录格式无效');
    this.snapshot.values={...this.snapshot.values,[key]:value};
    const prior=this.snapshot.pending[key];
    this.snapshot.pending={...this.snapshot.pending,[key]:{value,baseRevision:prior?.baseRevision??this.snapshot.revisions[key]??0,mutationId:this.uuid()}};
    if(this.snapshot.conflicts[key])this.snapshot.conflicts={...this.snapshot.conflicts,[key]:{...this.snapshot.conflicts[key],local:value}};
    this.snapshot.status=this.snapshot.user?'pending':'local';this.persist();this.emit();
    clearTimeout(this.timer);this.timer=setTimeout(()=>this.sync(),700);
  }
  async sync(){
    if(this.busy)return;this.busy=true;
    this.snapshot.status='syncing';this.emit();
    try{
      const response=await this.request('/api/state',{cache:'no-store',signal:AbortSignal.timeout(12000)});
      if(response.status===401){if(this.account!==null || !this.snapshot.ready)this.load(null);this.snapshot.user=null;this.snapshot.ready=true;this.snapshot.status='signin';this.emit();return;}
      if(!response.ok)throw new Error('cloud unavailable');
      const body=await response.json();
      if(!body.user?.id||!Array.isArray(body.records))throw new Error('invalid cloud data');
      if(this.account!==body.user.id)this.load(body.user.id);
      this.snapshot.user=body.user;
      for(const record of body.records){
        if(!validateEntry(record.key,record.value)||!Number.isSafeInteger(record.revision))continue;
        const pending=this.snapshot.pending[record.key];
        if(pending){
          if(JSON.stringify(pending.value)===JSON.stringify(record.value)){
            delete this.snapshot.pending[record.key];delete this.snapshot.conflicts[record.key];
            this.snapshot.values[record.key]=record.value;this.snapshot.revisions[record.key]=record.revision;
          }else if(record.revision!==pending.baseRevision){
            this.snapshot.conflicts[record.key]={local:pending.value,remote:record};
          }
        }else{
          this.snapshot.values[record.key]=record.value;this.snapshot.revisions[record.key]=record.revision;
          delete this.snapshot.conflicts[record.key];
        }
      }
      this.snapshot.ready=true;this.persist();this.emit();
      for(let count=0;count<160;count++){
        const key=Object.keys(this.snapshot.pending).find(k=>!this.snapshot.conflicts[k]);
        if(!key)break;
        const sent=this.snapshot.pending[key];
        const result=await this.request('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,...sent}),signal:AbortSignal.timeout(12000)});
        if(result.status===409){const conflict=await result.json();this.snapshot.conflicts[key]={local:this.snapshot.pending[key]?.value??sent.value,remote:conflict.record};continue;}
        if(!result.ok)throw new Error('write failed');
        const {record}=await result.json();
        if(!record||record.key!==key||!Number.isSafeInteger(record.revision)||!validateEntry(key,record.value))throw new Error('invalid receipt');
        this.snapshot.revisions[key]=record.revision;
        if(this.snapshot.pending[key]?.mutationId===sent.mutationId){delete this.snapshot.pending[key];this.snapshot.values[key]=record.value;}
        else if(this.snapshot.pending[key])this.snapshot.pending[key].baseRevision=record.revision;
        this.persist();this.emit();
      }
      this.snapshot.lastSynced=new Date().toISOString();
      this.snapshot.status=Object.keys(this.snapshot.conflicts).length?'conflict':Object.keys(this.snapshot.pending).length?'pending':'synced';
    }catch{
      if(!this.snapshot.ready && this.account===null)this.load(null);
      this.snapshot.ready=true;this.snapshot.status='offline';
    }finally{this.busy=false;this.persist();this.emit();}
  }
  resolve(key,choice){
    const conflict=this.snapshot.conflicts[key];if(!conflict)return;
    if(choice==='cloud'){
      if(conflict.remote){this.snapshot.values[key]=conflict.remote.value;this.snapshot.revisions[key]=conflict.remote.revision;}
      else{delete this.snapshot.values[key];delete this.snapshot.revisions[key];}
      delete this.snapshot.pending[key];
    }else{
      this.snapshot.pending[key]={value:this.snapshot.values[key],baseRevision:conflict.remote?.revision??0,mutationId:this.uuid()};
      this.snapshot.revisions[key]=conflict.remote?.revision??0;
    }
    delete this.snapshot.conflicts[key];this.persist();this.emit();this.sync();
  }
  export(){return {schema:'agent-fieldguide/1',exportedAt:new Date().toISOString(),entries:this.snapshot.values};}
  import(backup){if(!validateBackup(backup))throw new Error('备份格式不兼容或含无效记录');for(const [key,value] of Object.entries(backup.entries))this.set(key,value);}
  consumeGuestBackup(){this.snapshot.guestBackup=null;try{this.storage?.removeItem('agent-fieldguide/1/guest');}catch{}this.emit();}
  destroy(){clearTimeout(this.timer);this.listeners.clear();}
}
