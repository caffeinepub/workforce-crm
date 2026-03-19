import Array "mo:core/Array";
import Order "mo:core/Order";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Runtime "mo:core/Runtime";
import AccessControl "authorization/access-control";
import UserApproval "user-approval/approval";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  // Initialize the access control system
  let accessControlState = AccessControl.initState();

  let approvalState = UserApproval.initState(accessControlState);

  include MixinAuthorization(accessControlState);

  // User Profile
  public type UserProfile = {
    name : Text;
    department : Text;
    position : Text;
  };

  // User Management
  public type UserInfo = {
    principal : Principal;
    role : AccessControl.UserRole;
    isActive : Bool;
    profile : ?UserProfile;
  };

  // Attendance Record
  public type AttendanceRecord = {
    date : Text; // Format: YYYY-MM-DD
    clockIn : ?Time.Time;
    clockOut : ?Time.Time;
  };

  // Leave Request
  public type LeaveRequest = {
    id : Nat;
    employee : Principal;
    startDate : Text; // Format: YYYY-MM-DD
    endDate : Text; // Format: YYYY-MM-DD
    reason : Text;
    status : LeaveStatus;
    submittedAt : Time.Time;
  };

  public type LeaveStatus = {
    #pending;
    #approved;
    #rejected;
  };

  // Salary Record
  public type SalaryRecord = {
    employee : Principal;
    baseSalary : Nat;
    lastUpdated : Time.Time;
  };

  // Storage
  let userProfiles = Map.empty<Principal, UserProfile>();
  let userActiveStatus = Map.empty<Principal, Bool>();
  let userAttendance = Map.empty<Principal, Map.Map<Text, AttendanceRecord>>();
  let leaveRequests = Map.empty<Nat, LeaveRequest>();
  var nextLeaveRequestId : Nat = 1;
  let salaryRecords = Map.empty<Principal, SalaryRecord>();

  // Helper functions
  func getUserAttendanceMap(user : Principal) : Map.Map<Text, AttendanceRecord> {
    switch (userAttendance.get(user)) {
      case (?map) { map };
      case (null) {
        let newMap = Map.empty<Text, AttendanceRecord>();
        userAttendance.add(user, newMap);
        newMap;
      };
    };
  };

  func isUserActive(user : Principal) : Bool {
    switch (userActiveStatus.get(user)) {
      case (?active) { active };
      case (null) { true }; // Default to active
    };
  };

  func getTodayDateString() : Text {
    let now = Time.now();
    let days = now / (24 * 60 * 60 * 1_000_000_000);
    "day-" # Nat.toText(Int.abs(days));
  };

  // ============================================
  // First Admin Setup
  // ============================================

  // Returns true if any admin has been assigned
  public query func hasAnyAdmin() : async Bool {
    accessControlState.adminAssigned;
  };

  // Allows the first logged-in user to claim admin if no admin exists yet
  public shared ({ caller }) func promoteFirstAdmin() : async Bool {
    if (accessControlState.adminAssigned) {
      return false;
    };
    accessControlState.userRoles.add(caller, #admin);
    accessControlState.adminAssigned := true;
    true;
  };

  // ============================================
  // Approval & Authorization Management
  // ============================================

  public query ({ caller }) func isCallerApproved() : async Bool {
    AccessControl.hasPermission(accessControlState, caller, #admin) or UserApproval.isApproved(approvalState, caller);
  };

  public shared ({ caller }) func requestApproval() : async () {
    UserApproval.requestApproval(approvalState, caller);
  };

  public shared ({ caller }) func setApproval(user : Principal, status : UserApproval.ApprovalStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    UserApproval.setApproval(approvalState, user, status);
  };

  public query ({ caller }) func listApprovals() : async [UserApproval.UserApprovalInfo] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    UserApproval.listApprovals(approvalState);
  };

  // ============================================
  // Profile Management
  // ============================================

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile or admin can view all");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Admin adds a new employee with profile and assigns user role
  public shared ({ caller }) func adminAddEmployee(employee : Principal, profile : UserProfile) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add employees");
    };
    // Assign user role if not already assigned
    let currentRole = AccessControl.getUserRole(accessControlState, employee);
    if (currentRole == #guest) {
      AccessControl.assignRole(accessControlState, caller, employee, #user);
    };
    userProfiles.add(employee, profile);
  };

  // ============================================
  // User Management (Admin Only)
  // ============================================

  public query ({ caller }) func getAllUsers() : async [UserInfo] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view all users");
    };

    let users = Array.tabulate(
      userProfiles.size(),
      func(i : Nat) : UserInfo {
        let (principal, profile) = userProfiles.entries().toArray()[i];
        {
          principal = principal;
          role = AccessControl.getUserRole(accessControlState, principal);
          isActive = isUserActive(principal);
          profile = ?profile;
        };
      },
    );
    users;
  };

  public shared ({ caller }) func updateUserRole(user : Principal, role : AccessControl.UserRole) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can update user roles");
    };
    AccessControl.assignRole(accessControlState, caller, user, role);
  };

  public shared ({ caller }) func deactivateUser(user : Principal) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can deactivate users");
    };
    userActiveStatus.add(user, false);
  };

  public shared ({ caller }) func activateUser(user : Principal) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can activate users");
    };
    userActiveStatus.add(user, true);
  };

  // ============================================
  // Attendance Tracking
  // ============================================

  public shared ({ caller }) func clockIn() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can clock in");
    };
    if (not isUserActive(caller)) {
      Runtime.trap("User is deactivated");
    };

    let today = getTodayDateString();
    let attendanceMap = getUserAttendanceMap(caller);

    let record : AttendanceRecord = switch (attendanceMap.get(today)) {
      case (?existing) {
        if (existing.clockIn != null) {
          Runtime.trap("Already clocked in today");
        };
        {
          date = today;
          clockIn = ?Time.now();
          clockOut = existing.clockOut;
        };
      };
      case (null) {
        {
          date = today;
          clockIn = ?Time.now();
          clockOut = null;
        };
      };
    };

    attendanceMap.add(today, record);
  };

  public shared ({ caller }) func clockOut() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can clock out");
    };
    if (not isUserActive(caller)) {
      Runtime.trap("User is deactivated");
    };

    let today = getTodayDateString();
    let attendanceMap = getUserAttendanceMap(caller);

    let record : AttendanceRecord = switch (attendanceMap.get(today)) {
      case (?existing) {
        if (existing.clockIn == null) {
          Runtime.trap("Must clock in before clocking out");
        };
        if (existing.clockOut != null) {
          Runtime.trap("Already clocked out today");
        };
        {
          date = today;
          clockIn = existing.clockIn;
          clockOut = ?Time.now();
        };
      };
      case (null) {
        Runtime.trap("Must clock in before clocking out");
      };
    };

    attendanceMap.add(today, record);
  };

  public query ({ caller }) func getMyAttendance() : async [AttendanceRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view attendance");
    };

    let attendanceMap = getUserAttendanceMap(caller);
    attendanceMap.values().map(func(r : AttendanceRecord) : AttendanceRecord { r }).toArray();
  };

  public query ({ caller }) func getUserAttendance(user : Principal) : async [AttendanceRecord] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view other users' attendance");
    };

    let attendanceMap = getUserAttendanceMap(user);
    attendanceMap.values().map(func(r : AttendanceRecord) : AttendanceRecord { r }).toArray();
  };

  // ============================================
  // Leave Requests
  // ============================================

  public shared ({ caller }) func submitLeaveRequest(startDate : Text, endDate : Text, reason : Text) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can submit leave requests");
    };
    if (not isUserActive(caller)) {
      Runtime.trap("User is deactivated");
    };

    let requestId = nextLeaveRequestId;
    nextLeaveRequestId += 1;

    let request : LeaveRequest = {
      id = requestId;
      employee = caller;
      startDate = startDate;
      endDate = endDate;
      reason = reason;
      status = #pending;
      submittedAt = Time.now();
    };

    leaveRequests.add(requestId, request);
    requestId;
  };

  public query ({ caller }) func getMyLeaveRequests() : async [LeaveRequest] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view leave requests");
    };

    let requests = leaveRequests.values().filter(
        func(r : LeaveRequest) : Bool { r.employee == caller },
      ).toArray();
    requests;
  };

  public query ({ caller }) func getAllLeaveRequests() : async [LeaveRequest] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view all leave requests");
    };

    leaveRequests.values().toArray();
  };

  public shared ({ caller }) func approveLeaveRequest(requestId : Nat) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can approve leave requests");
    };

    switch (leaveRequests.get(requestId)) {
      case (?request) {
        let updatedRequest : LeaveRequest = {
          id = request.id;
          employee = request.employee;
          startDate = request.startDate;
          endDate = request.endDate;
          reason = request.reason;
          status = #approved;
          submittedAt = request.submittedAt;
        };
        leaveRequests.add(requestId, updatedRequest);
      };
      case (null) {
        Runtime.trap("Leave request not found");
      };
    };
  };

  public shared ({ caller }) func rejectLeaveRequest(requestId : Nat) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can reject leave requests");
    };

    switch (leaveRequests.get(requestId)) {
      case (?request) {
        let updatedRequest : LeaveRequest = {
          id = request.id;
          employee = request.employee;
          startDate = request.startDate;
          endDate = request.endDate;
          reason = request.reason;
          status = #rejected;
          submittedAt = request.submittedAt;
        };
        leaveRequests.add(requestId, updatedRequest);
      };
      case (null) {
        Runtime.trap("Leave request not found");
      };
    };
  };

  // ============================================
  // Salary Management
  // ============================================

  public shared ({ caller }) func setSalary(employee : Principal, baseSalary : Nat) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can set salaries");
    };

    let record : SalaryRecord = {
      employee = employee;
      baseSalary = baseSalary;
      lastUpdated = Time.now();
    };
    salaryRecords.add(employee, record);
  };

  public query ({ caller }) func getMySalary() : async ?SalaryRecord {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view salary");
    };

    salaryRecords.get(caller);
  };

  public query ({ caller }) func getUserSalary(employee : Principal) : async ?SalaryRecord {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view other users' salaries");
    };

    salaryRecords.get(employee);
  };

  public query ({ caller }) func getSalaryReport(employee : Principal) : async ?{
    baseSalary : Nat;
    attendanceDays : Nat;
  } {
    if (caller != employee and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own salary report or admin can view all");
    };

    switch (salaryRecords.get(employee)) {
      case (?record) {
        let attendanceMap = getUserAttendanceMap(employee);
        let attendanceDays = attendanceMap.size();
        ?{
          baseSalary = record.baseSalary;
          attendanceDays = attendanceDays;
        };
      };
      case (null) { null };
    };
  };

  // ============================================
  // Analytics (Admin Only)
  // ============================================

  public query ({ caller }) func getTotalUsersCount() : async Nat {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view analytics");
    };

    userProfiles.size();
  };

  public query ({ caller }) func getTotalAttendanceToday() : async Nat {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view analytics");
    };

    let today = getTodayDateString();
    var count = 0;

    for ((user, attendanceMap) in userAttendance.entries()) {
      switch (attendanceMap.get(today)) {
        case (?record) {
          if (record.clockIn != null) {
            count += 1;
          };
        };
        case (null) {};
      };
    };

    count;
  };

  public query ({ caller }) func getPendingLeaveCount() : async Nat {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view analytics");
    };

    var count = 0;
    for (request in leaveRequests.values()) {
      switch (request.status) {
        case (#pending) { count += 1 };
        case (_) {};
      };
    };
    count;
  };
};
