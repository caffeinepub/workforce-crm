import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export enum ApprovalStatus {
    pending = "pending",
    approved = "approved",
    rejected = "rejected"
}
export interface UserApprovalInfo {
    status: ApprovalStatus;
    principal: Principal;
}
export interface SalaryRecord {
    lastUpdated: Time;
    employee: Principal;
    baseSalary: bigint;
}
export type Time = bigint;
export interface LeaveRequest {
    id: bigint;
    status: LeaveStatus;
    endDate: string;
    submittedAt: Time;
    employee: Principal;
    startDate: string;
    reason: string;
}
export interface AttendanceRecord {
    date: string;
    clockOut?: Time;
    clockIn?: Time;
}
export interface UserInfo {
    principal: Principal;
    role: UserRole;
    isActive: boolean;
    profile?: UserProfile;
}
export interface UserProfile {
    name: string;
    department: string;
    position: string;
}
export enum LeaveStatus {
    pending = "pending",
    approved = "approved",
    rejected = "rejected"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    activateUser(user: Principal): Promise<void>;
    adminAddEmployee(employee: Principal, profile: UserProfile): Promise<void>;
    approveLeaveRequest(requestId: bigint): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    clockIn(): Promise<void>;
    clockOut(): Promise<void>;
    deactivateUser(user: Principal): Promise<void>;
    getAllLeaveRequests(): Promise<Array<LeaveRequest>>;
    getAllUsers(): Promise<Array<UserInfo>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getMyAttendance(): Promise<Array<AttendanceRecord>>;
    getMyLeaveRequests(): Promise<Array<LeaveRequest>>;
    getMySalary(): Promise<SalaryRecord | null>;
    getPendingLeaveCount(): Promise<bigint>;
    getSalaryReport(employee: Principal): Promise<{
        attendanceDays: bigint;
        baseSalary: bigint;
    } | null>;
    getTotalAttendanceToday(): Promise<bigint>;
    getTotalUsersCount(): Promise<bigint>;
    getUserAttendance(user: Principal): Promise<Array<AttendanceRecord>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getUserSalary(employee: Principal): Promise<SalaryRecord | null>;
    hasAnyAdmin(): Promise<boolean>;
    isCallerAdmin(): Promise<boolean>;
    isCallerApproved(): Promise<boolean>;
    listApprovals(): Promise<Array<UserApprovalInfo>>;
    promoteFirstAdmin(): Promise<boolean>;
    rejectLeaveRequest(requestId: bigint): Promise<void>;
    requestApproval(): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    setApproval(user: Principal, status: ApprovalStatus): Promise<void>;
    setSalary(employee: Principal, baseSalary: bigint): Promise<void>;
    submitLeaveRequest(startDate: string, endDate: string, reason: string): Promise<bigint>;
    updateUserRole(user: Principal, role: UserRole): Promise<void>;
}
