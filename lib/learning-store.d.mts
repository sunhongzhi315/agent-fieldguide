export class LearningStore {
  constructor(options?: any);
  snapshot: any;
  subscribe(callback: (snapshot:any)=>void): ()=>void;
  get(key:string,fallback:any): any;
  set(key:string,value:any): void;
  sync(): Promise<void>;
  resolve(key:string,choice:string): void;
  export(): any;
  import(backup:any): void;
  consumeGuestBackup(): void;
  destroy(): void;
}
