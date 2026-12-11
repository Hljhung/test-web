#include <stdio.h>
#include <math.h>
int main(void){
    double a,b,c,d,x1,x2,t;
    if(scanf("%lf %lf %lf",&a,&b,&c)!=3) return 0;
    if(fabs(a)<1e-12){
        if(fabs(b)<1e-12) printf("NO\n");
        else printf("%.2f\n", -c/b);
        return 0;
    }
    d=b*b-4*a*c;
    if(d<0) printf("NO\n");
    else if(fabs(d)<1e-9) printf("%.2f\n", -b/(2*a));
    else {
        d=sqrt(d);
        x1=(-b+d)/(2*a); x2=(-b-d)/(2*a);
        if(x1<x2){ t=x1; x1=x2; x2=t; }
        printf("%.2f %.2f\n", x1, x2);
    }
    return 0;
}
