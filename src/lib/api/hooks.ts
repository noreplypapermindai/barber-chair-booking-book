import { useEffect, useSyncExternalStore } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, hydrateStore, snapshot, subscribe, serverSnapshot } from './client';
import type { Command } from './contracts';
export function useStore(){const value=useSyncExternalStore(subscribe,snapshot,serverSnapshot);const qc=useQueryClient();useEffect(()=>{hydrateStore();return subscribe(()=>{void qc.invalidateQueries();});},[qc]);return value;}
export function useCommand(){const qc=useQueryClient();return useMutation({mutationFn:(c:Command)=>api.command(c),onSuccess:(_s,c)=>{if(['login','logout','demoLogin','reset'].includes(c.kind))qc.clear();else void qc.invalidateQueries();},onError:(e:Error)=>toast.error(e.message)});}
