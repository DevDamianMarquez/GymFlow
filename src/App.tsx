import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './lib/firebase';
import { useAuth } from './lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { handleFirestoreError, OperationType } from './lib/firestore-error-handler';
import { LogIn, LogOut, CheckCircle2, XCircle, Clock, CreditCard } from 'lucide-react';
import { toast } from 'sonner';

export default function App() {
  const { user, profile, loading, login, logout } = useAuth();
  const [attendance, setAttendance] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    const attendanceQuery = query(
      collection(db, 'attendance'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribeAttendance = onSnapshot(attendanceQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAttendance(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'attendance');
    });

    const unsubscribePlans = onSnapshot(collection(db, 'plans'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPlans(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'plans');
    });

    return () => {
      unsubscribeAttendance();
      unsubscribePlans();
    };
  }, [user]);

  const handleCheckIn = async () => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'attendance'), {
        userId: user.uid,
        userName: user.displayName || user.email,
        timestamp: serverTimestamp(),
      });
      toast.success('Check-in successful!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'attendance');
    }
  };

  const handleSubscribe = async (priceId: string) => {
    if (!user) {
      toast.error('Please login first');
      return;
    }
    try {
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId,
          customerEmail: user.email,
          userId: user.uid,
        }),
      });
      const session = await response.json();
      if (session.id) {
        // In a real app, you'd use Stripe.js to redirect
        // For this demo, we'll simulate a successful subscription update in Firestore
        toast.info('Redirecting to Stripe... (Simulated)');
        setTimeout(() => {
          toast.success('Subscription successful! (Simulated)');
        }, 2000);
      }
    } catch (error) {
      console.error('Subscription error:', error);
      toast.error('Failed to initiate checkout');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 bg-zinc-200 rounded-full"></div>
          <div className="h-4 w-32 bg-zinc-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900">
      {/* Navigation */}
      <nav className="border-b bg-white sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="bg-zinc-900 p-1.5 rounded-lg">
                <Clock className="h-6 w-6 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight">GymFlow</span>
            </div>
            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-4">
                  <div className="hidden md:flex flex-col items-end">
                    <span className="text-sm font-medium">{user.displayName || user.email}</span>
                    <Badge variant={profile?.subscriptionStatus === 'active' ? 'default' : 'secondary'} className="text-[10px] h-4">
                      {profile?.subscriptionStatus || 'inactive'}
                    </Badge>
                  </div>
                  <Button variant="ghost" size="icon" onClick={logout}>
                    <LogOut className="h-5 w-5" />
                  </Button>
                </div>
              ) : (
                <Button onClick={login} className="gap-2">
                  <LogIn className="h-4 w-4" />
                  Login with Google
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user ? (
          <div className="text-center py-20">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl mb-6">
              Manage your Gym <br />
              <span className="text-zinc-500">with precision.</span>
            </h1>
            <p className="text-lg text-zinc-600 mb-10 max-w-2xl mx-auto">
              The all-in-one micro SaaS for gym owners. Track attendance, manage subscriptions, and grow your community.
            </p>
            <Button size="lg" onClick={login} className="h-14 px-8 text-lg rounded-full">
              Get Started for Free
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Stats & Actions */}
            <div className="lg:col-span-1 space-y-6">
              <Card className="overflow-hidden border-none shadow-sm bg-zinc-900 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-zinc-400 text-xs uppercase tracking-widest font-mono">Member Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h2 className="text-3xl font-bold">{profile?.displayName || 'Member'}</h2>
                      <p className="text-zinc-400 text-sm">{profile?.email}</p>
                    </div>
                    {profile?.subscriptionStatus === 'active' ? (
                      <CheckCircle2 className="h-10 w-10 text-emerald-400" />
                    ) : (
                      <XCircle className="h-10 w-10 text-zinc-600" />
                    )}
                  </div>
                  <div className="mt-6 pt-6 border-t border-zinc-800 flex justify-between items-center">
                    <div className="flex flex-col">
                      <span className="text-zinc-500 text-[10px] uppercase tracking-wider">Role</span>
                      <span className="font-medium capitalize">{profile?.role}</span>
                    </div>
                    <Button 
                      onClick={handleCheckIn}
                      disabled={profile?.subscriptionStatus !== 'active'}
                      className="bg-white text-zinc-900 hover:bg-zinc-200"
                    >
                      Check In Now
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Subscription Plans
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {plans.length === 0 ? (
                    <div className="text-center py-4 text-zinc-500 text-sm italic">
                      No plans available yet.
                    </div>
                  ) : (
                    plans.map((plan) => (
                      <div key={plan.id} className="p-4 rounded-xl border bg-zinc-50 flex flex-col gap-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold">{plan.name}</h3>
                            <p className="text-2xl font-black">${plan.price}<span className="text-xs font-normal text-zinc-500">/mo</span></p>
                          </div>
                          <Badge variant="outline">Popular</Badge>
                        </div>
                        <ul className="text-xs space-y-1 text-zinc-600">
                          {plan.features?.map((f: string, i: number) => (
                            <li key={i} className="flex items-center gap-2">
                              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                              {f}
                            </li>
                          ))}
                        </ul>
                        <Button 
                          variant={profile?.planId === plan.id ? "outline" : "default"}
                          className="w-full mt-2"
                          onClick={() => handleSubscribe(plan.stripePriceId)}
                        >
                          {profile?.planId === plan.id ? "Current Plan" : "Subscribe"}
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Content */}
            <div className="lg:col-span-2">
              <Tabs defaultValue="attendance" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-8">
                  <TabsTrigger value="attendance">Attendance Log</TabsTrigger>
                  <TabsTrigger value="members" disabled={profile?.role !== 'admin'}>Admin: Members</TabsTrigger>
                </TabsList>
                
                <TabsContent value="attendance">
                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Activity</CardTitle>
                      <CardDescription>Your gym visits and check-ins.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {attendance.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={3} className="text-center py-10 text-zinc-500">
                                No attendance records found.
                              </TableCell>
                            </TableRow>
                          ) : (
                            attendance.map((record) => (
                              <TableRow key={record.id}>
                                <TableCell className="font-medium">
                                  {record.timestamp?.toDate().toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                  {record.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-emerald-600 bg-emerald-50 border-emerald-100">
                                    Verified
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="members">
                  <Card>
                    <CardHeader>
                      <CardTitle>Member Directory</CardTitle>
                      <CardDescription>Manage all gym members and their status.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-10 text-zinc-500 italic text-sm">
                        Admin dashboard features coming soon...
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
