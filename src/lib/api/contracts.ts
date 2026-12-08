export type Role = 'CUSTOMER' | 'OWNER' | 'STAFF' | 'ADMIN';
export type Approval = 'DRAFT' | 'PENDING' | 'CHANGES_REQUESTED' | 'REJECTED' | 'APPROVED';
export type Status = 'AWAITING_APPROVAL' | 'CONFIRMED' | 'CHECKED_IN' | 'IN_SERVICE' | 'COMPLETED' | 'REJECTED' | 'CANCELLED' | 'NO_SHOW' | 'EXPIRED';
export interface User { id: number; name: string; email: string; role: Role; shopIds: number[]; staffId: number | null; active: boolean; phone: string; preferences: boolean; password: string }
export interface Service { id: number; name: string; category: string; description: string; price: number; minutes: number; active: boolean }
/** One weekday of opening or working time, in whole hours; index 0 = Sunday. */
export interface DayHours { open: boolean; start: number; end: number; breakStart: number | null; breakEnd: number | null }
export interface Staff { id: number; shopId: number; name: string; serviceIds: number[]; active: boolean; start: number; end: number; hours?: DayHours[]; email?: string }
export interface Shop { id: number; ownerId: number; name: string; type: 'GENTS'|'LADIES'|'UNISEX'; area: string; address: string; description: string; image: 'gents'|'ladies'|'hero'; approval: Approval; operational: 'ACTIVE'|'PAUSED'|'SUSPENDED'; services: Service[]; start: number; end: number; autoConfirm: boolean; window: number; notice: number; buffer: number; reason: string; history: string[]; hours?: DayHours[]; gallery?: string[]; phone?: string; pincode?: string }
export interface Booking { id: string; customerId: number; customerName: string; shopId: number; staffId: number; services: Service[]; startAt: string; endAt: string; occupiedEnd: string; total: number; status: Status; code: string; source: 'ONLINE'|'WALK_IN'; history: string[]; reschedules: number; reviewed: boolean }
export interface Review { id: string; bookingId: string; shopId: number; customerName: string; rating: number; text: string; date: string; hidden: boolean }
export interface Block { id: string; shopId: number; staffId: number | null; startAt: string; endAt: string; reason: string; status: 'PENDING'|'APPROVED'|'REJECTED' }
export interface Notice { id: string; userId: number; text: string; bookingId: string; read: boolean; date: string }
export interface Ticket { id: string; userId: number; subject: string; category: string; description: string; status: 'OPEN'|'RESOLVED'; resolution: string; date: string; bookingId?: string }
export interface State { version: number; users: User[]; sessionId: number | null; shops: Shop[]; staff: Staff[]; bookings: Booking[]; reviews: Review[]; blocks: Block[]; notices: Notice[]; tickets: Ticket[]; audit: string[] }
export interface Slot { startAt: string; endAt: string; eligibleStaffIds: number[] }
export interface Filters { q?: string; area?: string; type?: string; category?: string; rating?: number; maxPrice?: number; open?: boolean; sort?: string; page?: number }
export interface Page<T> { items: T[]; page: number; size: number; totalElements: number; hasNext: boolean }
export type Command =
 | {kind:'login';email:string;password:string} | {kind:'demoLogin';role:Role} | {kind:'logout'} | {kind:'reset'}
 | {kind:'register';name:string;email:string;password:string;role:'CUSTOMER'|'OWNER'}
 | {kind:'book';shopId:number;serviceIds:number[];staffId:number|null;startAt:string;intent:string;walkIn?:string}
 | {kind:'transition';bookingId:string;status:Status;reason?:string;code?:string}
 | {kind:'reschedule';bookingId:string;startAt:string;staffId:number|null}
 | {kind:'reassign';bookingId:string;staffId:number}
 | {kind:'review';bookingId:string;rating:number;text:string}
 | {kind:'shopDecision';shopId:number;approval?:Approval;operational?:Shop['operational'];reason:string}
 | {kind:'saveShop';shop:Shop} | {kind:'saveService';shopId:number;service:Service} | {kind:'saveStaff';staff:Staff}
 | {kind:'block';block:Block} | {kind:'removeBlock';id:string} | {kind:'resetPassword';email:string;password:string} | {kind:'blockDecision';id:string;status:Block['status']}
 | {kind:'profile';name:string;phone:string;preferences:boolean} | {kind:'password';current:string;password:string}
 | {kind:'readNotice';id:string} | {kind:'ticket';subject:string;category:string;description:string;bookingId?:string}
 | {kind:'resolveTicket';id:string;resolution:string} | {kind:'moderateReview';id:string;reason:string}
 | {kind:'userStatus';id:number;active:boolean;reason:string};
