#include <stdio.h>
#include <math.h>
int main(void){
    double a,b;
    if(scanf("%lf %lf",&a,&b)!=2) return 0;
    if(fabs(a)<1e-12){
        if(fabs(b)<1e-12) printf("Vo so nghiem\n");
        else printf("Vo nghiem\n");
    } else printf("%.2f\n", -b/a);
    return 0;
}
