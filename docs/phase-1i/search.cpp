// Offline 10x10 search. Enumerate legal placements only to the current
// cutoff, pruning rows without columns or islands still available.
#include <algorithm>
#include <array>
#include <iostream>
#include <random>
#include <vector>
using namespace std;
array<int,100> grid;
vector<int> neighbors[100];
int island[10][10], answer[10];

int solutions(int row,int cols,int used,int nearCols,int limit) {
    if(row==10) return 1;
    int count=0;
    for(int options=cols & ~nearCols;options;options&=options-1) {
        int c=__builtin_ctz(options), id=island[row][c];
        if(used&id) continue;
        answer[row]=10*row+c;
        count+=solutions(row+1,cols^(1<<c),used|id,(5<<c)>>1,limit-count);
        if(count>=limit) break;
    }
    return count;
}

bool connected(int id,int size) {
    int queue[100]={int(find(grid.begin(),grid.end(),id)-grid.begin())};
    bool seen[100]={};
    seen[queue[0]]=true;
    int end=1;
    for(int j=0;j<end;j++) for(int i:neighbors[queue[j]]) {
        if(grid[i]!=id || seen[i]) continue;
        seen[i]=true;
        queue[end++]=i;
    }
    return end==size;
}
int main(int argc,char**argv) {
    // Preserve the historical searches when no minimum is specified.
    const int minimum = argc > 2 ? stoi(argv[2]) : 3;
    if (minimum < 3 || minimum > 5) return 2;
    for(int i=0;i<100;i++) for(int j=0;j<100;j++)
        if(abs(i/10-j/10)+abs(i%10-j%10)==1) neighbors[i].push_back(j);
    // Optional inclusive lower bound for replaying a published seed.
    const int first = argc > 3 ? stoi(argv[3]) : 1;
    if (first < 1) return 2;
    for(int seed=first;seed<=stoi(argv[1]);seed++){
        mt19937 rng(seed);
        for(int i=0;i<100;i++) grid[i]=i/20*2+(i%10)/5;
        int best=80;
        for(int step=0;step<4500;step++){
            int i=rng()%100;
            int a=grid[i], b=grid[neighbors[i][rng()%neighbors[i].size()]];
            if(a==b) continue;
            int n=count(grid.begin(),grid.end(),a);
            if(n<=minimum || count(grid.begin(),grid.end(),b)>=21) continue;
            grid[i]=b;
            if(!connected(a,n-1)){grid[i]=a;continue;}
            if(step<650) continue;
            for(int j=0;j<100;j++) island[j/10][j%10]=1<<grid[j];
            int score=solutions(0,1023,0,0,best+1);
            if(score==1){
                solutions(0,1023,0,0,1);
                cout<<seed<<" ";
                for(int x:grid) cout<<x;
                cout<<" ";
                for(int j=0;j<10;j++) cout<<(j?",":"")<<answer[j];
                cout<<endl;
                break;
            }
            if(score==0 || (score>best && best<80)) grid[i]=a;
            else best=min(best,score);
        }
    }
}
